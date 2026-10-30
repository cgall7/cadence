import type { HealthState } from "./form-data";
// @ts-ignore Explicit extensions also support Node's built-in TypeScript test runner.
import { MAX_JOURNAL_BYTES, parseJournalState } from "./journal-schema.ts";

export const BACKUP_EXTENSION = ".formbackup";
export const BACKUP_ITERATIONS = 600_000;
export const MAX_BACKUP_FILE_BYTES = Math.ceil((MAX_JOURNAL_BYTES + 4096) * 4 / 3) + 4096;
const MAX_PLAINTEXT_BYTES = MAX_JOURNAL_BYTES + 1024;
const FORMAT = "form-encrypted-backup";
const VERSION = 1;
const AAD = new TextEncoder().encode("form-encrypted-backup|1|AES-256-GCM|PBKDF2-SHA256|600000");
const encoder = new TextEncoder();

type Envelope = {
  format: typeof FORMAT;
  version: typeof VERSION;
  cipher: "AES-256-GCM";
  kdf: "PBKDF2-SHA256";
  iterations: typeof BACKUP_ITERATIONS;
  salt: string;
  iv: string;
  ciphertext: string;
};

export class BackupError extends Error {
  constructor(message: string) { super(message); this.name = "BackupError"; }
}

function webCrypto(): Crypto {
  if (!globalThis.crypto?.subtle) throw new BackupError("Encrypted backups require a secure browser connection.");
  return globalThis.crypto;
}
function checkPassword(password: string, creating: boolean) {
  if (typeof password !== "string" || password.length > 1024 || !password.length) throw new BackupError("Enter your backup passphrase.");
  if (creating && password.length < 12) throw new BackupError("Use a backup passphrase with at least 12 characters.");
}
function toBase64(bytes: Uint8Array): string {
  const chunks: string[] = [];
  for (let offset = 0; offset < bytes.length; offset += 32_768) {
    chunks.push(String.fromCharCode(...bytes.subarray(offset, offset + 32_768)));
  }
  return btoa(chunks.join(""));
}
function fromBase64(value: unknown, label: string, maximum: number, exact?: number): Uint8Array<ArrayBuffer> {
  if (typeof value !== "string" || !value.length || value.length > Math.ceil(maximum / 3) * 4 || value.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(value)) {
    throw new BackupError(`The backup ${label} is invalid.`);
  }
  let decoded: string;
  try { decoded = atob(value); }
  catch { throw new BackupError(`The backup ${label} is invalid.`); }
  if (decoded.length > maximum || (exact !== undefined && decoded.length !== exact)) throw new BackupError(`The backup ${label} is invalid.`);
  const bytes = new Uint8Array(decoded.length);
  for (let index = 0; index < decoded.length; index++) bytes[index] = decoded.charCodeAt(index);
  // Reject non-canonical encodings with unused padding bits set.
  if (toBase64(bytes) !== value) throw new BackupError(`The backup ${label} is invalid.`);
  return bytes;
}
async function deriveKey(password: string, salt: Uint8Array<ArrayBuffer>, usage: "encrypt" | "decrypt") {
  const crypto = webCrypto();
  const encodedPassword = encoder.encode(password);
  try {
    const material = await crypto.subtle.importKey("raw", encodedPassword, "PBKDF2", false, ["deriveKey"]);
    return await crypto.subtle.deriveKey(
      { name: "PBKDF2", hash: "SHA-256", salt, iterations: BACKUP_ITERATIONS },
      material,
      { name: "AES-GCM", length: 256 },
      false,
      [usage],
    );
  } finally { encodedPassword.fill(0); }
}
function parseEnvelope(text: string): { envelope: Envelope; salt: Uint8Array<ArrayBuffer>; iv: Uint8Array<ArrayBuffer>; ciphertext: Uint8Array<ArrayBuffer> } {
  if (typeof text !== "string" || text.length > MAX_BACKUP_FILE_BYTES || encoder.encode(text).byteLength > MAX_BACKUP_FILE_BYTES) throw new BackupError("The backup file is too large.");
  let value: unknown;
  try { value = JSON.parse(text); }
  catch { throw new BackupError("Choose a valid encrypted .formbackup file."); }
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new BackupError("Choose a valid encrypted .formbackup file.");
  const envelope = value as Record<string, unknown>;
  const keys = ["format", "version", "cipher", "kdf", "iterations", "salt", "iv", "ciphertext"];
  if (Object.keys(envelope).length !== keys.length || keys.some((key) => !Object.prototype.hasOwnProperty.call(envelope, key))) throw new BackupError("The backup format is invalid.");
  if (envelope.format !== FORMAT || envelope.version !== VERSION) throw new BackupError("This backup format or version is not supported.");
  if (envelope.cipher !== "AES-256-GCM" || envelope.kdf !== "PBKDF2-SHA256" || envelope.iterations !== BACKUP_ITERATIONS) throw new BackupError("This backup's encryption settings are not supported.");
  const salt = fromBase64(envelope.salt, "salt", 16, 16);
  const iv = fromBase64(envelope.iv, "nonce", 12, 12);
  const ciphertext = fromBase64(envelope.ciphertext, "contents", MAX_PLAINTEXT_BYTES + 16);
  if (ciphertext.byteLength < 17) throw new BackupError("The encrypted backup is incomplete.");
  return { envelope: envelope as unknown as Envelope, salt, iv, ciphertext };
}

/** Encrypt locally; the passphrase and derived key are never persisted or sent. */
export async function encryptBackup(state: HealthState, password: string): Promise<string> {
  checkPassword(password, true);
  const journal = parseJournalState(state);
  const crypto = webCrypto();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt, "encrypt");
  const plaintext = encoder.encode(JSON.stringify({ format: "form-journal", version: 1, exportedAt: new Date().toISOString(), state: journal }));
  if (plaintext.byteLength > MAX_PLAINTEXT_BYTES) throw new BackupError("The journal is too large to back up.");
  try {
    const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: AAD, tagLength: 128 }, key, plaintext);
    const envelope: Envelope = { format: FORMAT, version: VERSION, cipher: "AES-256-GCM", kdf: "PBKDF2-SHA256", iterations: BACKUP_ITERATIONS, salt: toBase64(salt), iv: toBase64(iv), ciphertext: toBase64(new Uint8Array(encrypted)) };
    return JSON.stringify(envelope);
  } finally { plaintext.fill(0); }
}

/** Decrypt and validate completely before the caller can choose to restore. */
export async function decryptBackup(text: string, password: string): Promise<HealthState> {
  checkPassword(password, false);
  const { salt, iv, ciphertext } = parseEnvelope(text);
  const crypto = webCrypto();
  const key = await deriveKey(password, salt, "decrypt");
  let plaintext: Uint8Array<ArrayBuffer>;
  try { plaintext = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv, additionalData: AAD, tagLength: 128 }, key, ciphertext)); }
  catch { throw new BackupError("The passphrase is incorrect or this backup has been changed. Nothing was restored."); }
  try {
    if (plaintext.byteLength > MAX_PLAINTEXT_BYTES) throw new BackupError("The decrypted backup is too large.");
    let payload: unknown;
    try { payload = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(plaintext)); }
    catch { throw new BackupError("The decrypted backup is not a valid journal."); }
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) throw new BackupError("The decrypted backup is not a valid journal.");
    const object = payload as Record<string, unknown>;
    const keys = ["format", "version", "exportedAt", "state"];
    if (Object.keys(object).length !== keys.length || keys.some((field) => !Object.prototype.hasOwnProperty.call(object, field)) || object.format !== "form-journal" || object.version !== 1 || typeof object.exportedAt !== "string" || !Number.isFinite(Date.parse(object.exportedAt))) throw new BackupError("The decrypted backup format is invalid.");
    try { return parseJournalState(object.state); }
    catch { throw new BackupError("The backup contains invalid journal records. Nothing was restored."); }
  } finally { plaintext.fill(0); }
}
