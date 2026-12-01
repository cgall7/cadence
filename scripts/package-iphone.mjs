import { execFileSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = new URL(process.argv[2] || 'http://127.0.0.1:8787');
if (source.protocol !== 'http:' || !['localhost', '127.0.0.1', '[::1]'].includes(source.hostname)) {
  throw new Error('Use the local Cadence production server URL.');
}
const output = path.resolve(process.argv[3] || path.join(root, 'outputs', 'Cadence-iPhone.zip'));
const scratch = await mkdtemp(path.join(tmpdir(), 'cadence-iphone-'));
const target = path.join(scratch, 'Cadence');

async function readShell(route) {
  const response = await fetch(new URL(route, source), { redirect: 'error' });
  const html = await response.text();
  if (!response.ok || !html.includes('form-app-shell') || !html.includes('/_next/static/')) {
    throw new Error('Could not read the production application shell at ' + route);
  }
  return html;
}

try {
  const assets = path.join(root, 'dist', 'client');
  const worker = await readFile(path.join(assets, 'sw.js'), 'utf8');
  if (worker.includes("const BUILD = '__FORM_BUILD__'")) throw new Error('Run the production build first.');
  const index = await readShell('/');
  const journal = await readShell('/journal');
  await mkdir(path.join(target, 'journal'), { recursive: true });
  for (const name of ['_next', 'images', 'favicon.svg', 'icon.svg', 'icon-192.png',
    'icon-512.png', 'manifest.webmanifest', 'sw.js']) {
    await cp(path.join(assets, name), path.join(target, name), { recursive: true });
  }
  await writeFile(path.join(target, 'index.html'), index);
  await writeFile(path.join(target, 'journal', 'index.html'), journal);
  await mkdir(path.dirname(output), { recursive: true });
  // Zip in a fresh directory so rebuilding never retains removed assets.
  const archive = path.join(scratch, 'Cadence-iPhone.zip');
  execFileSync('zip', ['-qr', archive, 'Cadence'], { cwd: scratch });
  await cp(archive, output);
  console.log(output);
} finally {
  await rm(scratch, { recursive: true, force: true });
}
