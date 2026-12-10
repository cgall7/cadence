import { easternDate, isCivilDate } from './civil-date.ts';
import { backupSchema, dates, emptyBackup, emptyDay, storageKey, type Day, type DaybookRecords } from './daybook.ts';

const movementPrefix = 'cadence.movement.v1.';

function readAdvent(storage: Storage) {
  const raw = storage.getItem(storageKey);
  return raw === null ? emptyBackup : backupSchema.parse(JSON.parse(raw));
}

function movementDay(checked: boolean): Day {
  return checked ? { ...emptyDay, checks: { movement: true } } : emptyDay;
}

export function affectsDaybook(key: string | null) {
  return key === null || key === storageKey || key.startsWith(movementPrefix);
}

export function readDaybook(storage: Storage): DaybookRecords {
  const days = { ...readAdvent(storage).days };
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (!key?.startsWith(movementPrefix)) continue;
    const date = key.slice(movementPrefix.length);
    if (isCivilDate(date) && !dates.includes(date) && storage.getItem(key) === '1') {
      days[date] = movementDay(true);
    }
  }
  return { days };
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
      storage.setItem(storageKey, JSON.stringify({ ...current, days: { ...current.days, [date]: day } }));
      return day;
    };
    return locks ? locks.request(storageKey, write) : write();
  }

  // Individual keys allow two windows to check different dates independently
  // and keep the existing Advent backup readable by earlier app versions.
  ensureEditable();
  const key = movementPrefix + date;
  const day = edit(movementDay(storage.getItem(key) === '1'));
  if (day.note || Object.keys(day.lifts).length || Object.keys(day.checks).some(item => item !== 'movement')) {
    throw new Error('This day only accepts a movement check-in.');
  }
  if (day.checks.movement) storage.setItem(key, '1');
  else storage.removeItem(key);
  return day;
}
