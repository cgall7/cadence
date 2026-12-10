const easternFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit',
});
const longDate = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric',
});

export const dateObject = (date: string) => new Date(date + 'T00:00:00Z');
export const dateLabel = (date: string) => longDate.format(dateObject(date));
export const easternDate = (now = new Date()) => easternFormat.format(now);

export function nextEasternMidnight(now: Date) {
  const today = easternDate(now);
  let start = now.getTime();
  // The longest Eastern civil day is 25 hours when daylight saving ends.
  let end = start + 26 * 60 * 60 * 1000;
  while (end - start > 1) {
    const midpoint = Math.floor((start + end) / 2);
    if (easternFormat.format(midpoint) === today) start = midpoint;
    else end = midpoint;
  }
  return end;
}

export function isCivilDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '0001-01-01') return false;
  const date = dateObject(value);
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value + 'T');
}
