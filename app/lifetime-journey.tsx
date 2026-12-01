'use client';

import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { dateLabel, dateObject, type Backup } from '../lib/daybook';
import { lifetimeJourney } from '../lib/lifetime-journey';
import { emptySeasonal, readSeasonalRoutines, seasonalChanged } from '../lib/season-routines';

const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
});
const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' });
const dayCount = (count: number) => count === 1 ? '1 day' : count + ' days';

export default function LifetimeJourney({ backup, today, onOpenDay, onOpenToday }: {
  backup: Backup; today: string;
  onOpenDay: (date: string) => void; onOpenToday: () => void;
}) {
  const [seasonal, setSeasonal] = useState(emptySeasonal);
  const [error, setError] = useState(false);
  useEffect(() => {
    function refresh() {
      try { setSeasonal(readSeasonalRoutines()); setError(false); }
      catch { setError(true); }
    }
    refresh();
    window.addEventListener(seasonalChanged, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(seasonalChanged, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);
  const journey = lifetimeJourney(backup, seasonal, today);
  const [recent] = journey.seasons;
  const week = recent ? Array.from({ length: 7 }, (_, i) => {
    const day = dateObject(recent.latest);
    day.setUTCDate(day.getUTCDate() - 6 + i);
    return day.toISOString().slice(0, 10);
  }).filter(date => date >= '0001-01-01') : [];
  return <section className="db-card db-recent-journey" aria-labelledby="recent-journey-heading">
    <h2 id="recent-journey-heading">Recent journey</h2>
    {error && <p role="status">Seasonal routines could not be read on this device.</p>}
    {recent ? <>
      <p className="db-recent-season"><strong>{recent.name}</strong> · {dayCount(recent.days)}<br />
        <small>Last practiced {dateFormat.format(new Date(recent.latest + 'T00:00:00Z'))}</small>
      </p>
      <div className="db-activity-week" role="group" aria-label="Seven days through your latest activity">
        {week.map(date => {
          const day = dateObject(date);
          const label = <><small>{weekday.format(day)}</small><strong>{day.getUTCDate()}</strong></>;
          return journey.activityDates.includes(date)
            ? <button type="button" className="db-activity-day" key={date} data-recorded
                aria-label={`Review activity for ${dateLabel(date)}`} onClick={() => onOpenDay(date)}>{label}</button>
            : <span className="db-activity-day" key={date} aria-label={`${dateLabel(date)}, no activity`}>{label}</span>;
        })}
      </div>
      <button type="button" className="db-progress-primary" onClick={() => onOpenDay(recent.latest)}>Review latest day <ArrowRight size={17} aria-hidden="true" /></button>
      <details className="db-progress-tools"><summary>Season history</summary>
        <p><strong>{dayCount(journey.days)} of practice</strong> · {journey.checkIns} {journey.checkIns === 1 ? 'check-in' : 'check-ins'}</p>
        <ul>{journey.seasons.map(s => <li key={s.latest} className="db-row"><div>
          <strong>{s.name}</strong> · {dayCount(s.days)}<br/>
          <small>Last practiced {dateFormat.format(new Date(s.latest + 'T00:00:00Z'))}</small>
          {s.routines.length > 0 && <div><small>{s.routines.join(' · ')}</small></div>}
        </div></li>)}</ul>
      </details>
    </> : <>
      <p>Your first check-in or reflection will appear here.</p>
      <button type="button" className="db-progress-primary" onClick={onOpenToday}>Open Today <ArrowRight size={17} aria-hidden="true" /></button>
    </>}
  </section>;
}
