import type { HealthState } from "./form-data";
// @ts-ignore Explicit extensions also support Node's built-in TypeScript test runner.
import { parseJournalState } from "./journal-schema.ts";

export const LOCAL_DATABASE_NAME = "form-private-journal";
export const LOCAL_DATABASE_VERSION = 1;
const STORE = "journal-and-settings";
const JOURNAL_KEY = "journal";
const BACKUP_KEY = "last-backup-created";
const OPEN_TIMEOUT = 12_000;
const TRANSACTION_TIMEOUT = 20_000;

export type LocalJournalSnapshot = { state: HealthState | null; version: number; updatedAt?: string };
export type SavedLocalJournal = { state: HealthState; version: number; updatedAt: string };

export class LocalStorageError extends Error {
  constructor(message: string) { super(message); this.name = "LocalStorageError"; }
}
export class LocalConflictError extends Error {
  constructor() { super("Your journal changed in another Cadence window. Reload the latest version and try that change again."); this.name = "LocalConflictError"; }
}

function storageError(error: unknown): LocalStorageError {
  const name = error && typeof error === "object" && "name" in error ? String(error.name) : "";
  if (name === "QuotaExceededError") return new LocalStorageError("This device is out of storage. Free some space and try again. Your previous journal is unchanged.");
  if (name === "SecurityError" || name === "InvalidStateError" || name === "NotAllowedError") return new LocalStorageError("Local storage is unavailable in this browser. Open Cadence in Safari or its Home Screen app and allow website storage.");
  if (name === "VersionError") return new LocalStorageError("A newer version of Cadence has used this journal. Update Cadence before opening it.");
  return new LocalStorageError("Cadence could not read or save its local journal. Your previous records have not been replaced. Try reopening the app.");
}
function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") return Promise.reject(new LocalStorageError("This browser does not provide local database storage. Your journal cannot be saved here."));
  return new Promise((resolve, reject) => {
    let settled = false;
    let request: IDBOpenDBRequest;
    const finishError = (error: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(error);
    };
    const timer = setTimeout(() => finishError(new LocalStorageError("Opening your journal is taking too long. Close other Cadence windows and try again.")), OPEN_TIMEOUT);
    try { request = indexedDB.open(LOCAL_DATABASE_NAME, LOCAL_DATABASE_VERSION); }
    catch (error) { finishError(storageError(error)); return; }
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE);
    };
    request.onblocked = () => finishError(new LocalStorageError("Another Cadence window is blocking a storage update. Close other Cadence windows and reopen this one."));
    request.onerror = () => finishError(storageError(request.error));
    request.onsuccess = () => {
      const database = request.result;
      database.onversionchange = () => database.close();
      if (settled) { database.close(); return; }
      settled = true;
      clearTimeout(timer);
      resolve(database);
    };
  });
}

function parseSnapshot(value: unknown): SavedLocalJournal {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new LocalStorageError("The local journal is damaged. It has not been overwritten. Restore an encrypted backup to recover your records.");
  const record = value as Record<string, unknown>;
  if (Object.keys(record).some((key) => !["state", "version", "updatedAt"].includes(key)) || !Number.isSafeInteger(record.version) || Number(record.version) < 1 || typeof record.updatedAt !== "string" || !Number.isFinite(Date.parse(record.updatedAt))) throw new LocalStorageError("The local journal metadata is damaged. It has not been overwritten.");
  try { return { state: parseJournalState(record.state), version: Number(record.version), updatedAt: record.updatedAt }; }
  catch { throw new LocalStorageError("The local journal contains invalid records. It has not been overwritten. Restore an encrypted backup to recover your records."); }
}

async function readValue(key: string): Promise<unknown> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    let transaction: IDBTransaction;
    try { transaction = database.transaction(STORE, "readonly"); }
    catch (error) { database.close(); reject(storageError(error)); return; }
    let result: unknown;
    let failure: Error | undefined;
    const timer = setTimeout(() => { failure = new LocalStorageError("Reading your local journal timed out. Reopen Cadence and try again."); try { transaction.abort(); } catch {} }, TRANSACTION_TIMEOUT);
    const request = transaction.objectStore(STORE).get(key);
    request.onsuccess = () => { result = request.result; };
    transaction.oncomplete = () => { clearTimeout(timer); database.close(); resolve(result); };
    transaction.onabort = () => { clearTimeout(timer); database.close(); reject(failure ?? storageError(transaction.error)); };
    transaction.onerror = () => { failure ??= storageError(transaction.error); };
  });
}

export async function loadLocalJournal(): Promise<LocalJournalSnapshot> {
  const record = await readValue(JOURNAL_KEY);
  return record === undefined ? { state: null, version: 0 } : parseSnapshot(record);
}

/** Validate first, then compare the revision and write in one IndexedDB transaction. */
async function writeLocalJournal(candidate: HealthState, expectedVersion: number, replaceDamaged = false): Promise<SavedLocalJournal> {
  if (!Number.isSafeInteger(expectedVersion) || expectedVersion < 0 || expectedVersion >= Number.MAX_SAFE_INTEGER) throw new LocalStorageError("The journal revision is invalid. Reopen Cadence before saving.");
  const state = parseJournalState(candidate);
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    let transaction: IDBTransaction;
    try { transaction = database.transaction(STORE, "readwrite"); }
    catch (error) { database.close(); reject(storageError(error)); return; }
    const store = transaction.objectStore(STORE);
    let saved: SavedLocalJournal | undefined;
    let failure: Error | undefined;
    const abort = (error: Error) => { failure = error; try { transaction.abort(); } catch {} };
    const timer = setTimeout(() => abort(new LocalStorageError("Saving your journal timed out. Reopen Cadence to check the last saved version.")), TRANSACTION_TIMEOUT);
    const read = store.get(JOURNAL_KEY);
    read.onsuccess = () => {
      try {
        let nextVersion = expectedVersion + 1;
        if (replaceDamaged) {
          // Explicit recovery may replace only an unreadable record. A journal
          // another window repaired in the meantime must never be overwritten.
          if (read.result === undefined) { abort(new LocalConflictError()); return; }
          let readable = false;
          try { parseSnapshot(read.result); readable = true; } catch {}
          if (readable) { abort(new LocalConflictError()); return; }
          const priorVersion = read.result && typeof read.result === "object" ? read.result.version : undefined;
          nextVersion = Number.isSafeInteger(priorVersion) && priorVersion >= 1 && priorVersion < Number.MAX_SAFE_INTEGER ? priorVersion + 1 : 1;
        } else {
          const current = read.result === undefined ? { version: 0 } : parseSnapshot(read.result);
          if (current.version !== expectedVersion) { abort(new LocalConflictError()); return; }
        }
        saved = { state, version: nextVersion, updatedAt: new Date().toISOString() };
        store.put(saved, JOURNAL_KEY);
      } catch (error) { abort(error instanceof Error ? error : storageError(error)); }
    };
    transaction.oncomplete = () => {
      clearTimeout(timer);
      database.close();
      if (!saved) { reject(new LocalStorageError("Your journal was not saved. Try again.")); return; }
      resolve(saved);
    };
    transaction.onabort = () => { clearTimeout(timer); database.close(); reject(failure ?? storageError(transaction.error)); };
    transaction.onerror = () => { failure ??= storageError(transaction.error); };
  });
}

export function saveLocalJournal(candidate: HealthState, expectedVersion: number): Promise<SavedLocalJournal> {
  return writeLocalJournal(candidate, expectedVersion);
}

/** Use only after explicit user confirmation of a validated backup restore.
 * Healthy or newly-created journals are rejected, so concurrent repairs survive.
 */
export function replaceDamagedLocalJournal(candidate: HealthState): Promise<SavedLocalJournal> {
  return writeLocalJournal(candidate, 0, true);
}

export async function getLastBackupAt(): Promise<string | null> {
  const value = await readValue(BACKUP_KEY);
  return typeof value === "string" && Number.isFinite(Date.parse(value)) ? value : null;
}

/** Records creation only: browsers cannot guarantee the user retained a download. */
export async function markBackupCreated(at = new Date().toISOString()): Promise<void> {
  if (!Number.isFinite(Date.parse(at))) throw new LocalStorageError("The backup date is invalid.");
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    let transaction: IDBTransaction;
    try { transaction = database.transaction(STORE, "readwrite"); }
    catch (error) { database.close(); reject(storageError(error)); return; }
    let failure: Error | undefined;
    const timer = setTimeout(() => { failure = new LocalStorageError("The backup was created, but its local reminder could not be updated."); try { transaction.abort(); } catch {} }, TRANSACTION_TIMEOUT);
    transaction.objectStore(STORE).put(at, BACKUP_KEY);
    transaction.oncomplete = () => { clearTimeout(timer); database.close(); resolve(); };
    transaction.onabort = () => { clearTimeout(timer); database.close(); reject(failure ?? storageError(transaction.error)); };
    transaction.onerror = () => { failure ??= storageError(transaction.error); };
  });
}

export async function requestPersistentStorage(): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.storage) return false;
  try {
    if (typeof navigator.storage.persisted === "function" && await navigator.storage.persisted()) return true;
    return typeof navigator.storage.persist === "function" ? await navigator.storage.persist() : false;
  } catch { return false; }
}

export async function storageDetails(): Promise<{ persisted: boolean; usage?: number; quota?: number }> {
  if (typeof navigator === "undefined" || !navigator.storage) return { persisted: false };
  let persisted = false;
  let estimate: StorageEstimate = {};
  try { if (typeof navigator.storage.persisted === "function") persisted = await navigator.storage.persisted(); } catch {}
  try { if (typeof navigator.storage.estimate === "function") estimate = await navigator.storage.estimate(); } catch {}
  return { persisted, ...(Number.isFinite(estimate.usage) ? { usage: estimate.usage } : {}), ...(Number.isFinite(estimate.quota) ? { quota: estimate.quota } : {}) };
}
