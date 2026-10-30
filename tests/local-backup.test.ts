import assert from "node:assert/strict";
import test from "node:test";
import type { HealthState } from "../lib/form-data";
// @ts-ignore Node's built-in TypeScript runner requires explicit extensions.
import { BACKUP_ITERATIONS, decryptBackup, encryptBackup, MAX_BACKUP_FILE_BYTES } from "../lib/backup.ts";
// @ts-ignore Node's built-in TypeScript runner requires explicit extensions.
import { parseJournalState } from "../lib/journal-schema.ts";
// @ts-ignore Node's built-in TypeScript runner requires explicit extensions.
import { loadLocalJournal, LocalStorageError, saveLocalJournal } from "../lib/local-journal.ts";

const passphrase = "test-only correct horse battery";
function journal(): HealthState {
  return { schemaVersion: 1, profile: { name: "Secret Test Name", calorieGoal: 2100, proteinGoal: 130, carbGoal: 250, fatGoal: 70, waterGoal: 2.5, activityGoal: 45, weightGoal: 155, unit: "lb" }, entries: [{ id: "food-1", date: "2026-10-30", type: "food", name: "Secret breakfast", meal: "Breakfast", calories: 420, protein: 22, carbs: 38, fat: 20, createdAt: "2026-10-30T12:00:00.000Z" }], habits: [{ id: "habit-1", title: "Mindful moment", dates: ["2026-10-30"] }] };
}
const backupPromise = encryptBackup(journal(), passphrase);

test("encrypted backup round-trips the journal without exposing health fields", async () => {
  const encoded = await backupPromise;
  const envelope = JSON.parse(encoded);
  assert.deepEqual(Object.keys(envelope).sort(), ["format", "version", "cipher", "kdf", "iterations", "salt", "iv", "ciphertext"].sort());
  assert.equal(envelope.iterations, BACKUP_ITERATIONS);
  for (const text of ["Secret Test Name", "Secret breakfast", "Mindful moment", passphrase, '"profile"', '"entries"', '"exportedAt"']) assert.equal(encoded.includes(text), false);
  assert.deepEqual(await decryptBackup(encoded, passphrase), journal());
});

test("independent backups use fresh salts, IVs and ciphertext", async () => {
  const first = JSON.parse(await backupPromise);
  const second = JSON.parse(await encryptBackup(journal(), passphrase));
  assert.notEqual(first.salt, second.salt);
  assert.notEqual(first.iv, second.iv);
  assert.notEqual(first.ciphertext, second.ciphertext);
});

test("wrong passphrases and tampering fail authentication", async () => {
  const encoded = await backupPromise;
  await assert.rejects(decryptBackup(encoded, "an incorrect password"), /incorrect or this backup has been changed/);
  const envelope = JSON.parse(encoded);
  const ciphertext = Buffer.from(envelope.ciphertext, "base64");
  ciphertext[0] ^= 1;
  await assert.rejects(decryptBackup(JSON.stringify({ ...envelope, ciphertext: ciphertext.toString("base64") }), passphrase), /incorrect or this backup has been changed/);
  const iv = Buffer.from(envelope.iv, "base64");
  iv[0] ^= 1;
  await assert.rejects(decryptBackup(JSON.stringify({ ...envelope, iv: iv.toString("base64") }), passphrase), /incorrect or this backup has been changed/);
});

test("unsupported versions, unsafe KDF parameters and malformed encodings fail before decryption", async () => {
  const envelope = JSON.parse(await backupPromise);
  for (const change of [{ version: 2 }, { iterations: 1 }, { iterations: 10_000_000_000 }, { kdf: "scrypt" }, { cipher: "AES-CBC" }, { extra: "unexpected" }, { salt: "!bad!" }, { iv: Buffer.alloc(8).toString("base64") }, { ciphertext: "AAAA" }]) {
    await assert.rejects(decryptBackup(JSON.stringify({ ...envelope, ...change }), passphrase));
  }
  await assert.rejects(decryptBackup("not JSON", passphrase), /valid encrypted/);
  await assert.rejects(decryptBackup("x".repeat(MAX_BACKUP_FILE_BYTES + 1), passphrase), /too large/);
});

test("backup creation rejects weak passphrases and invalid journals", async () => {
  await assert.rejects(encryptBackup(journal(), "short"), /at least 12/);
  await assert.rejects(encryptBackup(journal(), "x".repeat(1025)), /passphrase/);
  const state = journal();
  state.entries[0].calories = -1;
  await assert.rejects(encryptBackup(state, passphrase), /invalid records/);
});

test("valid encryption cannot smuggle invalid journal contents into restore", async () => {
  const envelope = JSON.parse(await backupPromise);
  const salt = Buffer.from(envelope.salt, "base64");
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(passphrase), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", iterations: BACKUP_ITERATIONS, salt }, material, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
  const invalid = journal();
  invalid.profile.waterGoal = 0;
  const bytes = new TextEncoder().encode(JSON.stringify({ format: "form-journal", version: 1, exportedAt: new Date().toISOString(), state: invalid }));
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv, tagLength: 128, additionalData: new TextEncoder().encode("form-encrypted-backup|1|AES-256-GCM|PBKDF2-SHA256|600000") }, key, bytes);
  await assert.rejects(decryptBackup(JSON.stringify({ ...envelope, iv: Buffer.from(iv).toString("base64"), ciphertext: Buffer.from(ciphertext).toString("base64") }), passphrase), /invalid journal records/);
});

test("portable journal validation rejects impossible dates, duplicate IDs, and non-finite values", () => {
  const state = journal();
  assert.deepEqual(parseJournalState(state), state);
  for (const changed of [
    { ...state, entries: [...state.entries, ...state.entries] },
    { ...state, entries: [{ ...state.entries[0], date: "2026-02-29" }] },
    { ...state, profile: { ...state.profile, calorieGoal: NaN } },
    { ...state, habits: [{ ...state.habits[0], dates: ["2026-10-30", "2026-10-30"] }] },
    { ...state, maliciousExtra: true },
  ]) assert.throws(() => parseJournalState(changed));
});

test("local storage is explicit about unavailable IndexedDB and invalid revisions", async () => {
  assert.equal(typeof indexedDB, "undefined");
  await assert.rejects(loadLocalJournal(), LocalStorageError);
  await assert.rejects(saveLocalJournal(journal(), -1), /revision is invalid/);
  await assert.rejects(saveLocalJournal(journal(), Number.MAX_SAFE_INTEGER), /revision is invalid/);
});
