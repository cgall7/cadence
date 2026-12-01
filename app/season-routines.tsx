'use client';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  routineTitle, routinesOn, changeRoutines, checkRoutine, emptySeasonal, readSeasonalRoutines, saveRoutine, seasonalChanged,
} from '../lib/season-routines';
import type { RoutineFields } from '../lib/season-routines';
import { savedCheckFeedback } from './check-feedback';

export default function SeasonalRoutines({ date, today, manage = false }: { date: string; today: string; manage?: boolean }) {
  const [data, setData] = useState(emptySeasonal);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [fields, setFields] = useState<RoutineFields>({ season: '', title: '', start: today, end: today });
  useEffect(() => {
    function load() {
      try { setData(readSeasonalRoutines()); }
      catch { setError('Your routines could not be read. Restore a saved backup to recover them.'); }
    }
    load();
    window.addEventListener('storage', load);
    window.addEventListener(seasonalChanged, load);
    return () => {
      window.removeEventListener('storage', load);
      window.removeEventListener(seasonalChanged, load);
    };
  }, []);
  const visible = routinesOn(data, date);
  function startEdit(id?: string) {
    setError('');
    const r = data.routines.find(item => item.id === id);
    setFields(r ? { season: r.season, title: r.title, start: r.start, end: r.end } : { season: '', title: '', start: today, end: today });
    setEditing(id ?? 'new');
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (!editing) return;
    try {
      const id = editing === 'new' ? crypto.randomUUID() : editing;
      await changeRoutines(v => saveRoutine(v, id, fields));
      setEditing(null);
      setError('');
    } catch {
      setError('Could not save. Give the routine and commitment a name, and include every saved check-in between the start and end dates.');
    }
  }
  if (!manage && !visible.length && !error) return null;
  return <section className={manage ? 'db-card' : 'db-card db-season-checks'}>
    <h2>{manage ? 'Seasonal routines' : 'My seasonal commitments'}</h2>
    {error && <p role="alert">{error}</p>}
    {manage ? <>
      {data.routines.filter(r => !r.plan).map(r => <div className="db-row" key={r.id}><div><strong>{r.title}</strong><br/><small>{r.season} · {r.start} to {r.end} · {r.checked.length} check-ins</small></div>
        <button type="button" aria-label={'Edit ' + r.title} onClick={() => startEdit(r.id)}>Edit</button></div>)}
      {editing ? <form onSubmit={save}>
        <p><label>Season or devotion<br/><input required maxLength={80} placeholder="St. Michael’s Lent" value={fields.season} onChange={e => setFields({ ...fields, season: e.target.value })}/></label></p>
        <p><label>Daily commitment<br/><input required maxLength={160} placeholder="Pray the St. Michael prayer" value={fields.title} onChange={e => setFields({ ...fields, title: e.target.value })}/></label></p>
        <p><label>Start date<br/><input required type="date" value={fields.start} onChange={e => setFields({ ...fields, start: e.target.value })}/></label></p>
        <p><label>End date<br/><input required type="date" min={fields.start} value={fields.end} onChange={e => setFields({ ...fields, end: e.target.value })}/></label></p>
        <div className="db-actions"><button type="submit">Save commitment</button><button type="button" onClick={() => { setEditing(null); setError(''); }}>Cancel</button></div>
      </form> : <div className="db-actions"><button type="button" onClick={() => startEdit()}>Add seasonal commitment</button></div>}
    </> : visible.map(r => <label className="db-row" key={date + r.id}>
      <input type="checkbox" checked={r.checked.includes(date)} disabled={date > today} onChange={async e => {
        const input = e.currentTarget;
        const { checked } = input;
        try {
          await changeRoutines(v => checkRoutine(v, r.id, date, today, checked));
          setError('');
          savedCheckFeedback(input, checked);
        } catch { setError('This check-in could not be saved. Please try again.'); }
      }}/><span><strong>{routineTitle(r, date)}</strong><small>{r.season}{r.plan && ' · ' + r.plan.category}</small></span>
    </label>)}
  </section>;
}
