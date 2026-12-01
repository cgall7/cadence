'use client';

import { useRef, useState } from 'react';
import type { Chapter } from '../lib/journey';
import { beginPlan, categories, editFrom, editPractice, planPractice, suggestion, type Category } from '../lib/season-plan';
import { changeRoutines, routineTitle, type SeasonalData } from '../lib/season-routines';

const shortDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const labelDate = (day: string) => shortDate.format(new Date(day));

export default function SeasonPlan({ chapter, date, today, data }: {
  chapter: Chapter; date: string; today: string; data: SeasonalData;
}) {
  const [editing, setEditing] = useState(false);
  const [category, setCategory] = useState<Category | null>(null);
  const [draft, setDraft] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const editButton = useRef<HTMLButtonElement>(null);
  const active = categories.some(key => {
    const r = planPractice(data, chapter, key);
    return r?.plan && !r.plan.draft;
  });
  const ended = today > chapter.days.at(-1)!;
  const pastDay = date < today && today <= chapter.days.at(-1)!;
  const current = category ? planPractice(data, chapter, category) : undefined;
  const from = editFrom(chapter, today, current);

  function closeEditor() {
    setEditing(false);
    setCategory(null);
    requestAnimationFrame(() => editButton.current?.focus({ preventScroll: true }));
  }

  async function save(edit: (latest: SeasonalData) => SeasonalData, success: string) {
    setBusy(true);
    try {
      await changeRoutines(edit);
      setMessage(success);
      closeEditor();
    } catch {
      setMessage('Could not save this change. Your existing commitments are still available.');
    } finally { setBusy(false); }
  }

  return <section className="journey-plan" aria-label={chapter.title + ' commitments'}>
    <h3>{chapter.title} commitments</h3>
    <ul>{categories.map(key => {
      if (category && category !== key) return null;
      const r = planPractice(data, chapter, key);
      const effective = editFrom(chapter, today, r);
      const showDay = editing && effective ? effective : date;
      const title = r ? routineTitle(r, showDay) : suggestion(chapter, key);
      return <li key={key}>{!category && <><small>{key}</small><p>{title}</p></>}
        {editing && category === null && effective && <button type="button" className="plan-link"
          onClick={() => { setCategory(key); setDraft(title); setMessage(''); }}>Edit {key.toLowerCase()} commitment</button>}
        {category === key && <form onSubmit={event => {
          event.preventDefault();
          if (draft.trim() && from) void save(latest => editPractice(latest, chapter, key, today, draft), 'Commitment saved from ' + labelDate(from) + '.');
        }}>
          <label>Your {key.toLowerCase()} commitment<textarea autoFocus required maxLength={160} rows={3} value={draft}
            onChange={event => setDraft(event.target.value)} /></label>
          {from && <small>Applies {labelDate(from)} through {labelDate(chapter.days.at(-1)!)}.</small>}
          <button type="button" className="plan-link" disabled={busy || draft === suggestion(chapter, key)}
            onClick={() => setDraft(suggestion(chapter, key))}>Use Cadence’s suggestion</button>
          <div className="plan-actions"><button className="plan-primary" type="submit" disabled={busy || !draft.trim()}>Save commitment</button>
            <button type="button" disabled={busy} className="plan-link" onClick={closeEditor}>Cancel</button></div>
        </form>}
      </li>;
    })}</ul>
    {!ended && !editing && !active && <button type="button" className="plan-primary" disabled={busy}
      onClick={() => void save(latest => beginPlan(latest, chapter, today), today < chapter.days[0]
        ? 'Your commitments start ' + labelDate(chapter.days[0]) + '.' : 'Your commitments are ready on Today.')}>Begin {chapter.title}</button>}
    {active && !editing && !ended && <small className="plan-started">{today < chapter.days[0] ? 'Starts ' + labelDate(chapter.days[0]) : 'Following this plan'}</small>}
    {!category && !ended && categories.some(key => editFrom(chapter,today,planPractice(data,chapter,key))) && <button type="button" ref={editButton}
      className="plan-link plan-toggle" aria-expanded={editing} disabled={busy}
      onClick={() => { setEditing(!editing); setCategory(null); setMessage(''); }}>{editing ? 'Close editor' : 'Edit commitments'}</button>}
    {pastDay && !editing && <small>Showing the plan for {labelDate(date)}.</small>}
    <div role="status" className="plan-status">{message}</div>
  </section>;
}
