'use client';

import { useRef, useState } from 'react';
import { familyChangeDate, familyRoutine, type DaybookRecords } from '../lib/daybook';
import { changeFamilyRoutine } from '../lib/daybook-storage';
import { cadenceHaptic } from '../lib/cadence-haptics';

export default function AdventRoutine({ today, records, onChange }: {
  today: string; records: DaybookRecords; onChange: (days: string[]) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const details = useRef<HTMLDetailsElement>(null);
  const from = familyChangeDate(records, today);
  if (!from) return null;
  const active = familyRoutine(records, from);
  const tomorrow = from > today;
  const scheduled = familyRoutine(records, today) !== active;
  const label = scheduled ? (active ? 'Starts tomorrow' : 'Ends today') : active ? 'On' : '';

  async function change(date: string) {
    setBusy(true);
    setError(false);
    try {
      const days = await changeFamilyRoutine(localStorage, date, !active, navigator.locks);
      onChange(days);
      cadenceHaptic('selection');
      if (details.current) {
        details.current.open = false;
        details.current.querySelector('summary')?.focus({ preventScroll: true });
        if (!tomorrow) document.querySelector('.db-hero-action')?.scrollIntoView({ block: 'nearest' });
      }
    } catch { setError(true); }
    finally { setBusy(false); }
  }
  return <details className="db-plan-tools db-family" ref={details}>
    <summary>Family Advent routine{label && ' · ' + label}</summary>
    <p>Follow the original family plan through Christmas Eve. It includes 13 extra practices most days, from prayer with your children to movement, fasting and time away from screens.</p>
    {tomorrow && <p>Changes start tomorrow. Earlier check-ins keep their wording.</p>}
    {error && <p role="alert">Couldn’t change the routine. Please try again.</p>}
    <button className="db-progress-primary" type="button" disabled={busy} onClick={() => change(from)}>
      {active ? 'Turn off family routine' : 'Use family routine'}{tomorrow && ' tomorrow'}
    </button>
  </details>;
}
