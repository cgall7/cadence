/** Browser-only offline lifecycle. No health records or credentials enter Cache API. */
export type OfflineStatus = {
  supported: boolean;
  ready: boolean;
  installing: boolean;
  updateAvailable: boolean;
  version: string | null;
  error: string | null;
};

type WorkerStatus = { ready?: boolean; version?: string | null; error?: string | null };
const listeners = new Set<(status: OfflineStatus) => void>();
const watched = new WeakSet<ServiceWorkerRegistration>();
let registration: ServiceWorkerRegistration | null = null;
let listening = false;
let lastError: string | null = null;

function supported() {
  return typeof window !== 'undefined' && window.isSecureContext && 'serviceWorker' in navigator;
}
function base(): OfflineStatus {
  return { supported: supported(), ready: false, installing: false,
    updateAvailable: false, version: null, error: null };
}
function send<T>(worker: ServiceWorker, type: string, timeout = 4000): Promise<T> {
  return new Promise((resolve, reject) => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => {
      channel.port1.close(); reject(new Error('The offline worker did not respond.'));
    }, timeout);
    channel.port1.onmessage = event => {
      clearTimeout(timer); channel.port1.close(); resolve(event.data as T);
    };
    try { worker.postMessage({ type }, [channel.port2]); }
    catch (error) { clearTimeout(timer); channel.port1.close(); reject(error); }
  });
}
async function findRegistration() {
  if (!supported()) return null;
  registration = await navigator.serviceWorker.getRegistration('/') ?? null;
  return registration;
}
async function notify() {
  const status = await getOfflineStatus();
  for (const listener of listeners) listener(status);
}
function watch(current: ServiceWorkerRegistration) {
  if (watched.has(current)) return;
  watched.add(current);
  const watchInstalling = () => {
    const worker = current.installing;
    if (!worker) return;
    lastError = null;
    void notify();
    worker.addEventListener('statechange', () => {
      if (worker.state === 'redundant' && !current.active) {
        lastError = 'Offline preparation did not finish. Open Cadence online and try again.';
      }
      void notify();
    });
  };
  current.addEventListener('updatefound', watchInstalling);
  watchInstalling();
}

function preparedWorker(current: ServiceWorkerRegistration): Promise<ServiceWorker> {
  // A fast installation can finish before register() resolves or before its
  // state listener is attached. Inspect both registration and worker state.
  const available = current.waiting ?? current.active;
  if (available) return Promise.resolve(available);
  const worker = current.installing;
  if (!worker) return Promise.reject(new Error('No offline worker is available.'));
  return new Promise((resolve, reject) => {
    const finish = (error?: Error) => {
      clearTimeout(timer);
      worker.removeEventListener('statechange', changed);
      if (error) reject(error); else resolve(current.waiting ?? current.active ?? worker);
    };
    const changed = () => {
      if (worker.state === 'installed' || worker.state === 'activated') finish();
      else if (worker.state === 'redundant') finish(new Error('Offline preparation failed.'));
    };
    const timer = setTimeout(() => finish(new Error('Offline preparation took too long.')), 45000);
    worker.addEventListener('statechange', changed);
    changed();
  });
}

/** Register once per page. onChange receives verified cache readiness, not just installation. */
export async function registerPwa(onChange?: (status: OfflineStatus) => void): Promise<ServiceWorkerRegistration | null> {
  if (onChange) listeners.add(onChange);
  if (!supported()) { await notify(); return null; }
  if (!listening) {
    listening = true;
    navigator.serviceWorker.addEventListener('controllerchange', () => { void notify(); });
    navigator.serviceWorker.addEventListener('message', event => {
      if (event.data?.type === 'FORM_OFFLINE_STATUS') void notify();
    });
  }
  try {
    registration = await navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' });
    lastError = null;
    watch(registration);
  } catch {
    registration = await findRegistration().catch(() => null);
    // A previously prepared local app can remain fully usable without network.
    if (!registration?.active) lastError = 'Offline setup needs an online visit in a supported browser.';
  }
  await notify();
  return registration;
}

/** Use when a component needs to remove its status listener on unmount. */
export function subscribeOfflineStatus(listener: (status: OfflineStatus) => void) {
  listeners.add(listener);
  void getOfflineStatus().then(listener);
  return () => { listeners.delete(listener); };
}

export async function getOfflineStatus(): Promise<OfflineStatus> {
  const result = base();
  if (!result.supported) { result.error = 'This browser does not support offline installation.'; return result; }
  const current = registration ?? await findRegistration().catch(() => null);
  result.installing = Boolean(current?.installing);
  result.updateAvailable = Boolean(current?.waiting && current?.active);
  result.error = lastError;
  const worker = current?.active ?? current?.waiting;
  if (!worker) return result;
  try {
    const status = await send<WorkerStatus>(worker, 'FORM_GET_OFFLINE_STATUS');
    result.ready = status.ready === true;
    result.version = typeof status.version === 'string' ? status.version : null;
    result.error = typeof status.error === 'string' ? status.error : result.ready ? null : lastError;
  } catch { result.error = 'Offline readiness could not be verified. Open Cadence online and try again.'; }
  return result;
}

/** Retry a failed/evicted download. This stores application assets, never journal data. */
export async function prepareOffline(): Promise<OfflineStatus> {
  if (!supported()) return getOfflineStatus();
  let current = registration ?? await findRegistration();
  if (!current) current = await registerPwa();
  if (!current) return getOfflineStatus();
  watch(current);
  try {
    if (!current.active && !current.waiting && !current.installing) {
      // Re-register triggers a new install after an earlier failed installation.
      current = await navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' });
      registration = current;
      watch(current);
    }
    // A waiting release has its own asset list. Preparing the previous active
    // worker against the new server HTML would reject the mismatched version.
    const worker = await preparedWorker(current);
    const result = await send<WorkerStatus>(worker, 'FORM_PREPARE_OFFLINE', 60000);
    lastError = typeof result.error === 'string' ? result.error : null;
    if (worker === current.waiting && current.active && result.ready) {
      lastError = 'An app update is prepared. Apply the update to finish offline setup.';
    }
  } catch { lastError = 'Offline preparation did not finish. Stay online and try again.'; }
  await notify();
  return getOfflineStatus();
}

/** Call only from a user action after saves finish. Resolves on control change;
 * the caller chooses when to reload. Existing caches remain for other open tabs. */
export async function activatePwaUpdate(): Promise<void> {
  const current = registration ?? await findRegistration();
  const worker = current?.waiting;
  if (!worker) return;
  await new Promise<void>((resolve, reject) => {
    const finish = (error?: Error) => {
      clearTimeout(timer);
      navigator.serviceWorker.removeEventListener('controllerchange', changed);
      if (error) reject(error); else resolve();
    };
    function changed() {
      if (navigator.serviceWorker.controller === worker) finish();
    }
    const timer = setTimeout(() => finish(new Error('The update has not activated yet. Please try again.')), 12000);
    navigator.serviceWorker.addEventListener('controllerchange', changed);
    if (navigator.serviceWorker.controller === worker) { finish(); return; }
    try { worker.postMessage({ type: 'FORM_ACTIVATE_UPDATE' }); }
    catch { finish(new Error('The update could not be activated. Please try again.')); }
  });
}
