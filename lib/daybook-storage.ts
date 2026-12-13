import { feastAction } from './feast-actions.ts';
import { easternDate, isCivilDate } from './civil-date.ts';
import { backupSchema, dates, emptyBackup, emptyDay, familyChangeDate, storageKey, type Day, type DaybookRecords } from './daybook.ts';

const movementPrefix = 'cadence.movement.v1.';
const prayerPrefix = 'cadence.prayer.v1.';
const feastPrefix = 'cadence.feast.v1.';
const reflectionPrefix = 'cadence.reflection.v1.';
const familyKey = 'cadence.advent.family.2026';
const prefixes = [movementPrefix, prayerPrefix, feastPrefix, reflectionPrefix];

function readAdvent(storage: Storage) {
  const raw = storage.getItem(storageKey);
  return raw === null ? emptyBackup : backupSchema.parse(JSON.parse(raw));
}

function readFamilyDays(storage: Storage, days: DaybookRecords['days']): string[] {
  const raw = storage.getItem(familyKey);
  if (raw === null) return Object.keys(days).length ? dates : [];
  const values = JSON.parse(raw);
  if (!Array.isArray(values) || !values.every(value => dates.includes(value))) throw new Error('Invalid Advent dates.');
  return values;
}

export async function changeFamilyRoutine(storage: Storage, from: string, enabled: boolean, locks?: LockManager) {
  function write() {
    const { days } = readAdvent(storage);
    const familyDays = readFamilyDays(storage, days);
    // Check again inside the lock in case another tab has just saved today.
    if (from !== familyChangeDate({ days, familyDays }, easternDate())) throw new Error('The first editable day changed.');
    const next = dates.filter(date => date < from ? familyDays.includes(date) : enabled);
    storage.setItem(familyKey, JSON.stringify(next));
    return next;
  }
  return locks ? locks.request(storageKey, write) : write();
}

export function affectsDaybook(key: string | null) {
  return key === null || key === storageKey || key === familyKey || prefixes.some(prefix => key.startsWith(prefix));
}

export function readDaybook(storage: Storage): DaybookRecords {
  const days = { ...readAdvent(storage).days };
  const familyDays = readFamilyDays(storage, days);
  const prayers: Record<string, true> = {};
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (!key) continue;
    const prefix = prefixes.find(candidate => key.startsWith(candidate));
    if (!prefix) continue;
    const date = key.slice(prefix.length);
    if (!isCivilDate(date)) continue;
    const value = storage.getItem(key);
    if (prefix === prayerPrefix) {
      if (value === '1') prayers[date] = true;
      continue;
    }
    if (dates.includes(date)) continue;
    const day = days[date] ?? emptyDay;
    if (prefix === reflectionPrefix) {
      if (value) days[date] = { ...day, note: value };
    } else if (value === '1' && (prefix !== feastPrefix || feastAction(date))) {
      const id = prefix === feastPrefix ? 'feast' : 'movement';
      days[date] = { ...day, checks: { ...day.checks, [id]: true } };
    }
  }
  return { days, familyDays, prayers };
}

// Each date is its own atomic write. Saving a prayer must never create an
// Advent entry, change the family routine or overwrite a note in another tab.
export function changePrayer(storage: Storage, date: string, checked: boolean) {
  if (!isCivilDate(date)) throw new Error('Choose a valid day.');
  if (date > easternDate()) throw new Error('This day has not opened.');
  if (checked) storage.setItem(prayerPrefix + date, '1');
  else storage.removeItem(prayerPrefix + date);
}

export async function changeDay(
  storage: Storage, date: string, edit: (current: Day) => Day, locks?: LockManager,
): Promise<Day> {
  if (!isCivilDate(date)) throw new Error('Choose a valid day.');

  function ensureEditable() {
    if (date > easternDate()) throw new Error('This day has not opened.');
  }

  if (dates.includes(date)) {
    const write = () => {
      ensureEditable();
      const current = readAdvent(storage);
      const day = edit(current.days[date] ?? emptyDay);
      const updated = backupSchema.parse({ ...current, days: { ...current.days, [date]: day } });
      // Distinguish the first write on a fresh install from existing family
      // records without changing the backup format or writing on a preview.
      if (!Object.keys(current.days).length && storage.getItem(familyKey) === null) {
        storage.setItem(familyKey, '[]');
      }
      storage.setItem(storageKey, JSON.stringify(updated));
      return day;
    };
    return locks ? locks.request(storageKey, write) : write();
  }

  // Keep the movement record compatible with earlier versions. Each edit
  // only writes its own field, preserving other edits from another window.
  ensureEditable();
  const checks: Day['checks'] = {};
  if (storage.getItem(movementPrefix + date) === '1') checks.movement = true;
  const celebrating = Boolean(feastAction(date));
  if (celebrating && storage.getItem(feastPrefix + date) === '1') checks.feast = true;
  const note = storage.getItem(reflectionPrefix + date) ?? '';
  const day = edit({ checks: { ...checks }, note, lifts: {} });
  const allowed = celebrating ? ['movement', 'feast'] : ['movement'];
  const changed = allowed.filter(id => day.checks[id] !== checks[id]);
  if (day.note.length > 10000 || Object.keys(day.lifts).length || changed.length + Number(day.note !== note) > 1 ||
      Object.keys(day.checks).some(item => !allowed.includes(item) || day.checks[item] !== true)) {
    throw new Error('Choose one of this day’s check-ins.');
  }
  if (day.note !== note) {
    if (day.note) storage.setItem(reflectionPrefix + date, day.note);
    else storage.removeItem(reflectionPrefix + date);
  } else if (changed.length) {
    const id = changed[0];
    const key = (id === 'feast' ? feastPrefix : movementPrefix) + date;
    if (day.checks[id]) storage.setItem(key, '1');
    else storage.removeItem(key);
  }
  return day;
}
