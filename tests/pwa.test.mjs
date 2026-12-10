import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { promisify } from 'node:util';
import vm from 'node:vm';
import ts from 'typescript';

const run = promisify(execFile);
const root = path.resolve(import.meta.dirname, '..');
const template = await readFile(path.join(root, 'public/sw.js'), 'utf8');
const browserSource = ts.transpileModule(await readFile(path.join(root, 'lib/pwa.ts'), 'utf8'), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText;
const origin = 'https://form.test';
const prefix = 'form-local-shell-v2-';
const assets = ['/_next/static/chunks/app-one.js', '/_next/static/css/app-one.css', '/icon-192.png'];
const shell = '<!doctype html><meta name="form-app-shell" content="local-v2"><script src="/_next/static/chunks/app-one.js"></script><link href="/_next/static/css/app-one.css" rel="stylesheet">';
const journalShell = html => html.replace('local-v2', 'local-v2-journal');
const key = request => typeof request === 'string' ? request : request.url;
const response = (body, type = 'text/html', options = {}) => new Response(body, { headers: { 'Content-Type': type }, ...options });

function workerFixture({ build = 'one', precache = assets, html = shell, journal = journalShell(html), stores = new Map(), portable = false } = {}) {
  const handlers = new Map();
  const calls = [];
  let networkAvailable = true;
  let networkHtml = html;
  let windowCount = 1;
  let skipCount = 0;
  let redirect = false;
  const cacheApi = {
    async open(name) {
      if (!stores.has(name)) stores.set(name, new Map());
      const rows = stores.get(name);
      return {
        async keys() { return [...rows.keys()].map(url => new Request(url)); },
        async match(request) { return rows.get(key(request))?.clone(); },
        async put(request, result) { rows.set(key(request), result.clone()); },
      };
    },
    async keys() { return [...stores.keys()]; },
    async delete(name) { return stores.delete(name); },
  };
  const context = vm.createContext({
    self: {
      location: { origin },
      clients: {
        async matchAll() { return Array.from({ length: windowCount }, () => ({ postMessage() {} })); },
        async claim() {},
      },
      async skipWaiting() { skipCount++; },
      addEventListener(type, handler) { handlers.set(type, handler); },
    },
    caches: cacheApi,
    async fetch(request, options) {
      calls.push({ url: key(request), options });
      if (!networkAvailable) throw new Error('Offline');
      if (redirect) {
        assert.equal(options.redirect, 'error');
        throw new TypeError('Redirect refused');
      }
      const pathname = new URL(key(request)).pathname;
      if (pathname === '/') return response(networkHtml);
      if (pathname === '/journal' && portable) throw new TypeError('Redirect refused');
      if (pathname === '/journal' || pathname === '/journal/') return response(journal);
      if (pathname.endsWith('.js')) return response('// application code', 'text/javascript');
      if (pathname.endsWith('.css')) return response('body {}', 'text/css');
      if (pathname.endsWith('.png')) return response('icon', 'image/png');
      throw new Error(`Unexpected download: ${pathname}`);
    },
    Request, Response, Headers, URL, AbortController, setTimeout, clearTimeout,
  });
  const source = build ? template.replace("const BUILD = '__FORM_BUILD__';", `const BUILD = '${build}';`)
    .replace('/*__FORM_PRECACHE__*/ []', JSON.stringify(precache)) : template;
  vm.runInContext(source, context);
  return {
    calls, stores, cacheApi,
    set online(value) { networkAvailable = value; },
    set html(value) { networkHtml = value; },
    set windows(value) { windowCount = value; },
    set redirect(value) { redirect = value; },
    get skips() { return skipCount; },
    evaluate(code) { return vm.runInContext(code, context); },
    async event(type, extra = {}) {
      let completion;
      handlers.get(type)({ waitUntil(promise) { completion = promise; }, ...extra });
      return completion;
    },
    request(request) {
      let result;
      handlers.get('fetch')({ request, respondWith(promise) { result = promise; } });
      return result;
    },
    navigate(url = '/') {
      return this.request({ url: origin + url, method: 'GET', mode: 'navigate', headers: new Headers() });
    },
  };
}

test('production install prepares a complete offline launch without canonical HTML fallback requests', async () => {
  const fixture = workerFixture();
  await fixture.event('install');
  assert.equal((await fixture.evaluate('status()')).ready, true);
  assert.equal(fixture.stores.get(prefix + 'one').size, assets.length + 2);
  assert.equal(fixture.skips, 0, 'installation must wait for user consent before replacing an active worker');
  assert.ok(fixture.calls.every(call => call.options.redirect === 'error'));
  assert.ok(fixture.calls.every(call => !call.url.endsWith('.html')));
  fixture.online = false;
  assert.equal(await (await fixture.navigate()).text(), shell);
  assert.equal(await (await fixture.navigate('/journal')).text(), journalShell(shell));
  assert.equal(await (await fixture.navigate('/journal/')).text(), journalShell(shell));
  for (const asset of assets) assert.equal((await fixture.request(new Request(origin + asset))).ok, true);
  const downloads = fixture.calls.length;
  await fixture.evaluate('prepare()');
  assert.equal(fixture.calls.length, downloads, 'an already prepared version works without network');
});

test('offline preparation shares concurrent downloads and supports portable journal URLs', async () => {
  const fixture = workerFixture({ portable: true });
  await Promise.all([fixture.event('install'), fixture.evaluate('prepare()'), fixture.evaluate('prepare()')]);
  assert.deepEqual(fixture.calls.map(call => new URL(call.url).pathname), [...assets, '/', '/journal', '/journal/']);
  fixture.online = false;
  assert.equal(await (await fixture.navigate('/journal')).text(), journalShell(shell));
});

test('offline preparation refuses to use the Today shell for the journal', async () => {
  const fixture = workerFixture({ journal: shell });
  await assert.rejects(fixture.event('install'), /Sign in online/);
  assert.equal((await fixture.evaluate('status()')).ready, false);
});

test('development workers never report offline readiness', async () => {
  const fixture = workerFixture({ build: null });
  assert.equal((await fixture.evaluate('status()')).ready, false);
  await assert.rejects(fixture.event('install'), /production build/);
  assert.equal(fixture.navigate(), undefined);
});

test('API, MCP, authentication, remote, RSC, and writes never enter the cache handler', () => {
  const fixture = workerFixture();
  for (const route of ['/api/state', '/api/maple', '/mcp', '/signin-with-chatgpt', '/auth/callback', '/?_rsc=123', '/journal?tab=1', '/journal/more']) {
    assert.equal(fixture.request(new Request(origin + route)), undefined, route);
    assert.equal(fixture.navigate(route), undefined, route);
  }
  assert.equal(fixture.request(new Request('https://other.test/_next/static/app-one.js')), undefined);
  assert.equal(fixture.request(new Request(origin + assets[0], { method: 'POST', body: '{}' })), undefined);
  for (const headers of [{ RSC: '1' }, { 'Next-Router-State-Tree': 'x' }, { Accept: 'text/x-component' }]) {
    assert.equal(fixture.request(new Request(origin + assets[0], { headers })), undefined);
  }
});

test('redirected auth and sign-in HTML cannot become a saved shell or script', async () => {
  const fixture = workerFixture();
  fixture.redirect = true;
  await assert.rejects(fixture.event('install'), /Redirect refused/);
  assert.equal(fixture.stores.has(prefix + 'one'), false);
  fixture.redirect = false;
  fixture.html = '<html><h1>Sign in to continue</h1></html>';
  await assert.rejects(fixture.event('install'), /Sign in online/);
  assert.equal(fixture.stores.has(prefix + 'one'), false);
  assert.equal(await fixture.evaluate(`validAsset(new Response('<html>Sign in</html>', {headers: {'Content-Type': 'text/html'}}), '${origin + assets[0]}')`), false);
  assert.equal(await fixture.evaluate(`validShell(new Response(${JSON.stringify(shell.replace('app-one.js', 'app-unknown.js'))}, {headers: {'Content-Type': 'text/html'}}))`), false);
});

test('a static server can deliver the exact allowlisted Cadence manifest as octet-stream', async () => {
  const fixture = workerFixture({ precache: [...assets, '/manifest.webmanifest'] });
  const manifest = { short_name: 'Cadence', display: 'standalone', scope: '/', start_url: '/' };
  async function check(url, body) {
    return fixture.evaluate(`validAsset(new Response(${JSON.stringify(body)}, {
      headers: { 'Content-Type': 'application/octet-stream' }
    }), ${JSON.stringify(url)})`);
  }
  assert.equal(await check(origin + '/manifest.webmanifest', JSON.stringify(manifest)), true);
  for (const body of ['<html>Sign in', '{}', JSON.stringify({ ...manifest, scope: '/elsewhere' })]) {
    assert.equal(await check(origin + '/manifest.webmanifest', body), false);
  }
  assert.equal(await check(origin + '/other.webmanifest', JSON.stringify(manifest)), false);
  assert.equal(await check('https://elsewhere.test/manifest.webmanifest', JSON.stringify(manifest)), false);
});

test('an old active worker never replaces its saved shell with a new release', async () => {
  const fixture = workerFixture();
  await fixture.event('install');
  const nextShell = shell.replaceAll('app-one.', 'app-two.');
  fixture.html = nextShell;
  assert.equal(await (await fixture.navigate()).text(), nextShell, 'online navigation can show the current deployment');
  fixture.online = false;
  assert.equal(await (await fixture.navigate()).text(), shell, 'offline navigation retains a matching shell and assets');
});

test('updates preserve assets for open tabs and only activate on an explicit request', async () => {
  const old = workerFixture();
  await old.event('install');
  const next = workerFixture({ build: 'two', stores: old.stores,
    precache: assets.map(asset => asset.replace('app-one.', 'app-two.')),
    html: shell.replaceAll('app-one.', 'app-two.') });
  await next.event('install');
  assert.equal(next.skips, 0);
  await next.event('message', { data: { type: 'FORM_ACTIVATE_UPDATE' }, ports: [] });
  assert.equal(next.skips, 1);
  await next.event('activate');
  assert.equal(next.stores.has(prefix + 'one'), true);
  next.online = false;
  assert.equal(await (await next.request(new Request(origin + assets[0]))).text(), '// application code');
  next.stores.set('unrelated-cache', new Map());
  next.windows = 0;
  await next.event('activate');
  assert.equal(next.stores.has(prefix + 'one'), false);
  assert.equal(next.stores.has(prefix + 'two'), true);
  assert.equal(next.stores.has('unrelated-cache'), true);
});

test('eviction is reflected in readiness and a missing shell gives a local reconnect screen', async () => {
  const fixture = workerFixture();
  await fixture.event('install');
  const store = fixture.stores.get(prefix + 'one');
  store.delete(origin + assets[0]);
  assert.equal((await fixture.evaluate('status()')).ready, false);
  await fixture.evaluate('prepare()');
  assert.equal((await fixture.evaluate('status()')).ready, true);
  store.delete(origin + '/');
  fixture.online = false;
  const fallback = await fixture.navigate();
  assert.equal(fallback.status, 503);
  assert.match(await fallback.text(), /A moment to reconnect/);
  assert.equal(store.has(origin + '/'), false, 'the reconnect screen must never replace the real app shell');
});

class MockWorker extends EventTarget {
  state = 'activated';
  messages = [];
  ready = true;
  onActivate = () => {};
  postMessage(data, ports = []) {
    this.messages.push(data.type);
    if (data.type === 'FORM_ACTIVATE_UPDATE') this.onActivate();
    else ports[0]?.postMessage({ ready: this.ready, version: 'test', error: null });
  }
}

function browserFixture(registration, register = async () => registration) {
  const serviceWorker = Object.assign(new EventTarget(), {
    controller: registration?.active ?? null,
    register,
    async getRegistration() { return registration; },
  });
  class MockMessageChannel {
    constructor() {
      this.port1 = { onmessage: null, close() {} };
      this.port2 = { postMessage: data => queueMicrotask(() => this.port1.onmessage?.({ data })) };
    }
  }
  const context = vm.createContext({ exports: {}, window: { isSecureContext: true },
    navigator: { serviceWorker }, MessageChannel: MockMessageChannel, setTimeout, clearTimeout });
  vm.runInContext(browserSource, context);
  return { api: context.exports, serviceWorker };
}

function registrationWith(values = {}) {
  return Object.assign(new EventTarget(), { active: null, waiting: null, installing: null }, values);
}

test('preparation handles an installation that finishes before register resolves', async () => {
  const registration = registrationWith();
  const worker = new MockWorker();
  let registrations = 0;
  const fixture = browserFixture(registration, async () => {
    registrations++;
    registration.active = worker;
    return registration;
  });
  assert.equal((await fixture.api.prepareOffline()).ready, true);
  assert.equal(registrations, 1);
  assert.ok(worker.messages.includes('FORM_PREPARE_OFFLINE'));
});

test('preparation observes an in-flight first install and does not register twice', async () => {
  const worker = new MockWorker();
  worker.state = 'installing';
  const registration = registrationWith({ installing: worker });
  let registrations = 0;
  const fixture = browserFixture(registration, async () => { registrations++; return registration; });
  const prepared = fixture.api.prepareOffline();
  setTimeout(() => {
    registration.active = worker;
    registration.installing = null;
    worker.state = 'activated';
    worker.dispatchEvent(new Event('statechange'));
  }, 0);
  assert.equal((await prepared).ready, true);
  assert.equal(registrations, 0);
});

test('retry prepares the waiting version while readiness still describes the active offline app', async () => {
  const active = new MockWorker();
  const waiting = new MockWorker();
  waiting.state = 'installed';
  const fixture = browserFixture(registrationWith({ active, waiting }));
  const status = await fixture.api.prepareOffline();
  assert.equal(status.ready, true);
  assert.equal(status.updateAvailable, true);
  assert.ok(waiting.messages.includes('FORM_PREPARE_OFFLINE'));
  assert.ok(!active.messages.includes('FORM_PREPARE_OFFLINE'));
});

test('update activation waits for the requested worker and leaves reload to the UI', async () => {
  const active = new MockWorker();
  const waiting = new MockWorker();
  const fixture = browserFixture(registrationWith({ active, waiting }));
  let resolved = false;
  waiting.onActivate = () => {
    fixture.serviceWorker.controller = new MockWorker();
    fixture.serviceWorker.dispatchEvent(new Event('controllerchange'));
  };
  const activated = fixture.api.activatePwaUpdate().then(() => { resolved = true; });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(resolved, false, 'an unrelated control change is not the requested update');
  fixture.serviceWorker.controller = waiting;
  fixture.serviceWorker.dispatchEvent(new Event('controllerchange'));
  await activated;
  assert.deepEqual(waiting.messages, ['FORM_ACTIVATE_UPDATE']);
});

test('update activation handles a worker already activated by another tab', async () => {
  const waiting = new MockWorker();
  const fixture = browserFixture(registrationWith({ active: new MockWorker(), waiting }));
  fixture.serviceWorker.controller = waiting;
  await fixture.api.activatePwaUpdate();
  assert.deepEqual(waiting.messages, []);
});

test('asset generation uses content revisions and is idempotent without touching framework headers', async () => {
  const fixture = await mkdtemp(path.join(os.tmpdir(), 'form-pwa-assets-'));
  try {
    await mkdir(path.join(fixture, 'public'), { recursive: true });
    await mkdir(path.join(fixture, 'dist/client/_next/static/chunks'), { recursive: true });
    await writeFile(path.join(fixture, 'public/sw.js'), template);
    await writeFile(path.join(fixture, 'dist/client/_next/static/chunks/app.js'), '// one');
    await writeFile(path.join(fixture, 'dist/client/_next/static/chunks/app.css'), 'body{}');
    await writeFile(path.join(fixture, 'dist/client/_next/static/chunks/app.js.map'), 'must not cache');
    await writeFile(path.join(fixture, 'dist/client/_headers'), '/_next/static/*\n  Cache-Control: public, max-age=31536000, immutable\n');
    const generate = () => run(process.execPath, [path.join(root, 'scripts/generate-pwa-assets.mjs')], { cwd: fixture });
    await generate();
    const firstWorker = await readFile(path.join(fixture, 'dist/client/sw.js'), 'utf8');
    const firstHeaders = await readFile(path.join(fixture, 'dist/client/_headers'), 'utf8');
    assert.match(firstWorker, /const BUILD = '[a-f0-9]{20}'/);
    assert.ok(!firstWorker.includes('app.js.map'));
    assert.ok(firstHeaders.startsWith('/_next/static/*\n  Cache-Control: public, max-age=31536000, immutable\n'));
    await generate();
    assert.equal(await readFile(path.join(fixture, 'dist/client/sw.js'), 'utf8'), firstWorker);
    assert.equal(await readFile(path.join(fixture, 'dist/client/_headers'), 'utf8'), firstHeaders);
    await writeFile(path.join(fixture, 'dist/client/_next/static/chunks/app.js'), '// two');
    await generate();
    assert.notEqual(await readFile(path.join(fixture, 'dist/client/sw.js'), 'utf8'), firstWorker);
  } finally { await rm(fixture, { recursive: true, force: true }); }
});
