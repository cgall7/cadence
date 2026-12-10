/* Cadence's offline shell contains application code only. Journal records belong
 * exclusively to IndexedDB; API, MCP, authentication and external requests are
 * deliberately outside this worker's cache allowlist. The build replaces the
 * two placeholders below with a content-derived revision and exact asset list. */
const BUILD = '__FORM_BUILD__';
const PRECACHE = /*__FORM_PRECACHE__*/ [];
const CACHE_PREFIX = 'form-local-shell-v2-';
const CACHE_NAME = CACHE_PREFIX + BUILD;
const SHELLS = [
  { path: '/', marker: 'local-v2', aliases: ['/'] },
  { path: '/journal', marker: 'local-v2-journal', aliases: ['/journal', '/journal/'] },
];
const SHELL_BY_PATH = new Map(SHELLS.flatMap(shell => shell.aliases.map(path => [path, shell])));
const ASSETS = new Set(PRECACHE.map(path => new URL(path, self.location.origin).href));
const built = BUILD !== '__FORM_BUILD__' && PRECACHE.length > 0;
let preparation;
// Inline fallback avoids framework canonical redirects for .html asset URLs.
const OFFLINE_FALLBACK_HTML = "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta name=\"theme-color\" content=\"#f7f9f7\"><title>Cadence \u2014 Finish offline setup</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f7f9f7;color:#3d6044;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif}main{padding:32px;max-width:360px}h1{font-size:40px;letter-spacing:-2px;font-weight:550}h2{font-size:22px;font-weight:500}p{font-size:14px;line-height:1.7;color:#77866f}a{display:inline-block;margin-top:15px;padding:12px 18px;background:#456b4d;color:white;text-decoration:none;border-radius:10px}</style></head><body><main><h1>cadence</h1><h2>A moment to reconnect.</h2><p>Your local journal stays on this device. Open Cadence online once to finish downloading the app for offline use.</p><a href=\"/\">Try again</a></main></body></html>\n";

function cacheableRequest(request) {
  const url = new URL(request.url);
  return request.method === 'GET' && url.origin === self.location.origin &&
    !url.search && !request.headers.has('RSC') &&
    !request.headers.has('Next-Router-State-Tree') &&
    !request.headers.get('Accept')?.includes('text/x-component');
}

function immutableAsset(url) {
  return url.origin === self.location.origin && !url.search &&
    /^\/_next\/static\/[A-Za-z0-9_./-]+\.(?:js|css|woff2?)$/.test(url.pathname);
}

async function validAsset(response, url) {
  if (!response.ok || response.redirected || response.type === 'opaque') return false;
  const actual = new URL(response.url || url);
  if (actual.href !== url) return false;
  const type = (response.headers.get('Content-Type') || '').toLowerCase();
  const path = new URL(url).pathname;
  if (path.endsWith('.js')) return /(?:javascript|ecmascript)/.test(type);
  if (path.endsWith('.css')) return type.includes('text/css');
  if (/\.(?:png|jpg|jpeg|webp|svg|ico)$/.test(path)) return type.startsWith('image/');
  if (/\.woff2?$/.test(path)) return /(?:font|octet-stream)/.test(type);
  if (path.endsWith('.webmanifest')) {
    if (/(?:json|manifest)/.test(type)) return true;
    // Basic static servers sometimes omit the web manifest MIME mapping.
    if (url !== new URL('/manifest.webmanifest', self.location.origin).href || !ASSETS.has(url) ||
        type.split(';')[0].trim() !== 'application/octet-stream') return false;
    try {
      const manifest = await response.clone().json();
      return manifest?.short_name === 'Cadence' && manifest.start_url === '/' &&
        manifest.scope === '/' && manifest.display === 'standalone';
    } catch { return false; }
  }
  return false;
}

function shellUrl(path) {
  return new URL(path, self.location.origin).href;
}

async function validShell(response, shell = SHELLS[0]) {
  if (!response.ok || response.redirected || response.type === 'opaque' ||
      !(response.headers.get('Content-Type') || '').includes('text/html')) return false;
  const url = response.url || shellUrl(shell.path);
  if (!shell.aliases.some(path => shellUrl(path) === url)) return false;
  const html = await response.clone().text();
  const meta = html.match(/<meta\b[^>]*>/gi) || [];
  if (!meta.some(tag => /\bname=["']form-app-shell["']/i.test(tag) &&
      /\bcontent=["']([^"']+)["']/i.exec(tag)?.[1] === shell.marker)) return false;
  // Never overwrite an old version's offline shell with a new release's HTML.
  // The new release is prepared independently by its waiting service worker.
  const references = [...html.matchAll(/\b(?:src|href)=["']([^"']+)["']/gi)]
    .map(match => { try { return new URL(match[1], url); } catch { return null; } })
    .filter(url => url && immutableAsset(url));
  return references.some(url => url.pathname.endsWith('.js')) &&
    references.every(url => ASSETS.has(url.href));
}

async function network(request, timeout = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    return await fetch(request, { credentials: 'same-origin', cache: 'no-store',
      redirect: 'error', signal: controller.signal });
  } finally { clearTimeout(timer); }
}

async function downloadShell(cache, shell) {
  const key = shellUrl(shell.path);
  const saved = await cache.match(key);
  if (saved && await validShell(saved, shell)) return;
  for (const path of shell.aliases) {
    // Portable file servers can require a trailing slash for a directory.
    // Try the allowlisted URL directly without following any redirects.
    const request = new Request(shellUrl(path), { headers: { Accept: 'text/html' } });
    const response = await network(request).catch(() => null);
    if (response && await validShell(response, shell)) {
      await cache.put(key, response);
      return;
    }
  }
  throw new Error('Sign in online to prepare this version for offline use.');
}

async function download() {
  if (!built) throw new Error('Offline support is prepared in a production build.');
  // An already complete version needs no network, including when its server
  // has advanced to a newer release or the phone has lost its connection.
  if ((await status()).ready) return;
  const cache = await caches.open(CACHE_NAME);
  // Small batches avoid excessive parallel downloads on mobile connections.
  for (let i = 0; i < PRECACHE.length; i += 5) {
    const results = await Promise.allSettled(PRECACHE.slice(i, i + 5).map(async path => {
      const url = new URL(path, self.location.origin).href;
      if (await cache.match(url)) return;
      const response = await network(new Request(url));
      if (!await validAsset(response, url)) throw new Error('An offline asset was unavailable.');
      await cache.put(url, response);
    }));
    const failure = results.find(result => result.status === 'rejected');
    if (failure) throw failure.reason;
  }
  for (const shell of SHELLS) await downloadShell(cache, shell);
  if (!(await status()).ready) throw new Error('The offline download is incomplete.');
}

function prepare() {
  preparation ??= download().finally(() => { preparation = undefined; });
  return preparation;
}

async function status() {
  if (!built) return { ready: false, version: null, error: 'Offline support requires a production build.' };
  const cache = await caches.open(CACHE_NAME);
  const keys = new Set((await cache.keys()).map(request => request.url));
  if (!SHELLS.every(shell => keys.has(shellUrl(shell.path))) || PRECACHE.some(path => !keys.has(shellUrl(path)))) {
    return { ready: false, version: BUILD, error: null };
  }
  const valid = await Promise.all(SHELLS.map(async shell => {
    const response = await cache.match(shellUrl(shell.path));
    return response && await validShell(response, shell);
  }));
  return { ready: valid.every(Boolean), version: BUILD, error: null };
}

async function broadcastStatus() {
  const data = { type: 'FORM_OFFLINE_STATUS', ...await status() };
  const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  for (const client of clients) client.postMessage(data);
}

self.addEventListener('install', event => {
  // A failed installation leaves any working previous version untouched.
  event.waitUntil(prepare().catch(async error => {
    await caches.delete(CACHE_NAME);
    throw error;
  }));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // Open tabs may still refer to old hashed assets. Retain their caches until
    // activation occurs without windows; never delete unrelated browser caches.
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (windows.length === 0) {
      for (const name of await caches.keys()) {
        if (name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME) await caches.delete(name);
      }
    }
    await self.clients.claim();
    await broadcastStatus();
  })());
});

self.addEventListener('message', event => {
  const type = event.data?.type;
  const reply = data => event.ports[0]?.postMessage(data);
  if (type === 'FORM_GET_OFFLINE_STATUS') {
    event.waitUntil(status().then(reply).catch(() => reply({ ready: false, version: BUILD, error: 'Unable to inspect the offline cache.' })));
  } else if (type === 'FORM_PREPARE_OFFLINE') {
    event.waitUntil(prepare().then(async () => { reply(await status()); await broadcastStatus(); })
      .catch(() => reply({ ready: false, version: built ? BUILD : null,
        error: built ? 'Offline preparation did not finish. Stay online and try again.' : 'Offline support requires a production build.' })));
  } else if (type === 'FORM_ACTIVATE_UPDATE') {
    // This message is sent only after the user's explicit Update action.
    event.waitUntil(self.skipWaiting());
    reply({ accepted: true });
  }
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (!built || !cacheableRequest(request)) return;
  const url = new URL(request.url);
  const shell = SHELL_BY_PATH.get(url.pathname);
  if (request.mode === 'navigate' && shell) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const key = shellUrl(shell.path);
      try {
        const response = await network(request, 5000);
        if (await validShell(response, shell)) await cache.put(key, response.clone());
        // A valid online new release may be shown immediately. Only a matching
        // build's validated HTML is stored as this version's offline shell.
        if (response.ok && (response.headers.get('Content-Type') || '').includes('text/html')) return response;
      } catch { /* The saved local app remains usable offline or after sign-in expires. */ }
      return await cache.match(key) || new Response(OFFLINE_FALLBACK_HTML, {
        status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    })());
  } else if (ASSETS.has(url.href) || immutableAsset(url)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const current = await cache.match(url.href);
      if (current) return current;
      // Old tabs can finish loading their own immutable chunks after an update.
      if (immutableAsset(url)) {
        for (const name of await caches.keys()) {
          if (name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME) {
            const previous = await (await caches.open(name)).match(request);
            if (previous) return previous;
          }
        }
      }
      const response = await network(request);
      if (ASSETS.has(url.href) && await validAsset(response, url.href)) await cache.put(url.href, response.clone());
      return response;
    })());
  }
});
