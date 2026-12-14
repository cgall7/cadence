import { execFileSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = new URL(process.argv[2] || 'http://127.0.0.1:8787');
if (source.protocol !== 'http:' || !['localhost', '127.0.0.1', '[::1]'].includes(source.hostname)) {
  throw new Error('Use the local Cadence production server URL.');
}
const output = path.resolve(process.argv[3] || path.join(root, 'outputs', 'Cadence-iPhone.zip'));
await mkdir(path.dirname(output), { recursive: true });
const scratch = await mkdtemp(path.join(path.dirname(output), '.cadence-iphone-'));
const target = path.join(scratch, 'Cadence');

async function fromServer(route) {
  return fetch(new URL(route, source), { redirect: 'error', signal: AbortSignal.timeout(15000) });
}

async function readShell(route, marker) {
  const response = await fromServer(route);
  const html = await response.text();
  const tags = html.match(/<meta\b[^>]*>/gi) ?? [];
  const isShell = tags.some(tag => /\bname=["']form-app-shell["']/i.test(tag) &&
    /\bcontent=["']([^"']+)["']/i.exec(tag)?.[1] === marker);
  if (!response.ok || !isShell || !html.includes('/_next/static/')) {
    throw new Error('Could not read the production application shell at ' + route);
  }
  return html;
}

try {
  const assets = path.join(root, 'dist', 'client');
  const worker = await readFile(path.join(assets, 'sw.js'), 'utf8');
  if (worker.includes("const BUILD = '__FORM_BUILD__'")) throw new Error('Run the production build first.');
  const servedWorker = await fromServer('/sw.js');
  if (!servedWorker.ok || await servedWorker.text() !== worker) {
    throw new Error('Restart the local production server with the current Cadence build.');
  }
  const [index, journal] = await Promise.all([readShell('/', 'local-v2'), readShell('/journal', 'local-v2-journal')]);
  await mkdir(path.join(target, 'journal'), { recursive: true });
  for (const name of ['_next', 'images', 'cadence-mark.svg', 'favicon.svg', 'icon.svg', 'icon-180.png', 'icon-192.png',
    'icon-512.png', 'manifest.webmanifest', 'sw.js']) {
    await cp(path.join(assets, name), path.join(target, name), { recursive: true });
  }
  await writeFile(path.join(target, 'index.html'), index);
  await writeFile(path.join(target, 'journal', 'index.html'), journal);
  // Stage and publish on the same filesystem so a failed build leaves the
  // previously packaged app available and readers never see a partial ZIP.
  const archive = path.join(scratch, 'Cadence-iPhone.zip');
  execFileSync('zip', ['-qr', archive, 'Cadence'], { cwd: scratch });
  await rename(archive, output);
  console.log(output);
} finally {
  await rm(scratch, { recursive: true, force: true });
}
