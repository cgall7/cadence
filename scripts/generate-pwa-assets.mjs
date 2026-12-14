import { createHash } from 'node:crypto';
import { readFile, writeFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const client = path.join(root, 'dist/client');
const template = await readFile(path.join(root, 'public/sw.js'), 'utf8');
if (!template.includes("'__FORM_BUILD__'") || !template.includes('/*__FORM_PRECACHE__*/ []')) {
  throw new Error('The service worker build placeholders are missing.');
}
const assets = [];
async function walk(relative = '') {
  for (const item of await readdir(path.join(client, relative), { withFileTypes: true })) {
    const next = path.posix.join(relative, item.name);
    if (item.isDirectory()) await walk(next);
    else if (item.isFile() && (
      next.startsWith('_next/static/') && /\.(?:js|css|woff2?)$/.test(next) ||
      /^(?:cadence-mark\.svg|favicon\.svg|icon(?:-\d+)?\.(?:png|svg)|manifest\.webmanifest)$/.test(next) ||
      next.startsWith('images/') && /\.(?:png|jpe?g|webp|svg)$/.test(next)
    )) assets.push('/' + next);
  }
}
await walk();
assets.sort();
if (!assets.some(asset => asset.endsWith('.js')) || !assets.some(asset => asset.endsWith('.css'))) {
  throw new Error('Build Cadence before generating its offline worker.');
}
const hash = createHash('sha256').update(template);
let totalBytes = 0;
for (const asset of assets) {
  const filename = path.join(client, asset.slice(1));
  const bytes = await readFile(filename);
  totalBytes += bytes.byteLength;
  hash.update(asset).update(bytes);
}
const revision = hash.digest('hex').slice(0,20);
// Replace only the declared build value; the sentinel comparison stays intact.
const worker = template.replace("const BUILD = '__FORM_BUILD__';", `const BUILD = '${revision}';`)
  .replace('/*__FORM_PRECACHE__*/ []', JSON.stringify(assets));
await writeFile(path.join(client, 'sw.js'), worker);
const headersPath = path.join(client, '_headers');
let headers = await readFile(headersPath, 'utf8').catch(() => '');
const headerStart = '# Cadence offline headers begin';
const headerEnd = '# Cadence offline headers end';
headers = headers.replace(/\n?# Cadence offline headers begin\n[\s\S]*?# Cadence offline headers end\n?/g, '');
// Remove the unmarked block produced by earlier copies of this script too.
headers = headers.replace(/\n?# Cadence updates its worker and install metadata through normal browser checks\.\n\/sw\.js\n  Cache-Control: no-cache\n  Service-Worker-Allowed: \/\n\/manifest\.webmanifest\n  Cache-Control: no-cache\n?/g, '');
headers = headers.trimEnd() + `\n${headerStart}\n/sw.js\n  Cache-Control: no-cache\n  Service-Worker-Allowed: /\n/manifest.webmanifest\n  Cache-Control: no-cache\n${headerEnd}\n`;
await writeFile(headersPath, headers);
console.log(`Cadence offline build ${revision}: ${assets.length} assets, ${Math.round(totalBytes / 1024)} KiB; shell prepared on first online visit.`);
