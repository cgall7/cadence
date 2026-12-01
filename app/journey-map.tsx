'use client';

import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { ArrowDown, Check, ChevronLeft, ChevronRight, Circle, Cross, Dot, Leaf, Maximize2, Minimize2 } from 'lucide-react';
import { dateLabel, dates, filledSets, items, type Backup } from '../lib/daybook';
import { adventStart, journeyChapters, journeyYear, trailStops } from '../lib/journey';
import { routinesOn, readSeasonalRoutines, emptySeasonal, seasonalChanged, type SeasonalData } from '../lib/season-routines';
import type { mountJourneyTrail } from './journey-trail';
import SeasonPlan from './season-plan';
import './journey-map.css';


const weekday = new Intl.DateTimeFormat('en-US', {weekday:'short', timeZone:'UTC'});
const fullDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const shortDate = new Intl.DateTimeFormat('en-US', {month:'short',day:'numeric', timeZone:'UTC'});

function ChapterArt({ art, previous, direction, onPaint }: {
  art: string; previous: string; direction?: 'next' | 'previous'; onPaint: (src: string) => void;
}) {
  // Hold the last decoded landscape behind the incoming scene, even on a cold
  // first visit. Each keyed destination keeps its backdrop until it unmounts.
  const [backdrop] = useState(previous);
  const [ready, setReady] = useState(false);
  const source = '/images/journey-' + art + '.webp';
  return <div className="journey-chapter-frame" aria-hidden="true" style={{ backgroundImage: 'url("' + backdrop + '")' }}>
    <div className="journey-chapter-art" data-art={art} data-date-direction={direction}>
      {/* eslint-disable-next-line @next/next/no-img-element -- The offline archive serves these pre-sized WebPs directly. */}
      <img src={source} alt="" decoding="async" data-ready={ready} onLoad={event => {
        setReady(true);
        onPaint(event.currentTarget.currentSrc);
      }} onError={event => {
        const img = event.currentTarget;
        if (img.getAttribute('src') !== source) return;
        img.src = art === 'advent' || art === 'michael' ? '/images/journey-abbey.png' : '/images/season-' + art.split('-')[0] + '.webp';
      }} />
    </div>
  </div>;
}

export default function JourneyMap({titleRef, date, today, backup, direction, onSelect, onOpen}: {
  titleRef: RefObject<HTMLHeadingElement | null>; date: string; today: string; backup: Backup;
  direction?: 'next' | 'previous';
  onSelect: (date: string) => void; onOpen: () => void;
}) {
  const year = journeyYear(date);
  const chapters = useMemo(() => journeyChapters(year), [year]);
  const index = chapters.findIndex(chapter => chapter.days.includes(date));
  const chapter = chapters[index];
  const canvas = useRef<HTMLCanvasElement>(null);
  const trail = useRef<ReturnType<typeof mountJourneyTrail>>(undefined);
  const viewport = useRef<HTMLDivElement>(null);
  const [enlarged, setEnlarged] = useState(false);
  const position = chapter.position;
  const selection = useRef(position);
  const [lastLandscape, setLastLandscape] = useState('/images/journey-abbey.png');
  const [seasonal, setSeasonal] = useState<SeasonalData>(emptySeasonal);

  useEffect(() => {
    function read() {
      try { setSeasonal(readSeasonalRoutines()); }
      catch { setSeasonal(emptySeasonal); }
    }
    read();
    window.addEventListener('storage',read);
    window.addEventListener(seasonalChanged,read);
    return () => {
      window.removeEventListener('storage',read);
      window.removeEventListener(seasonalChanged,read);
    };
  }, []);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const startingStop = selection.current;
    let cancelled = false;
    void import('./journey-trail').then(({mountJourneyTrail}) => {
      if (cancelled) return;
      trail.current = mountJourneyTrail(element);
      trail.current?.select(startingStop);
      trail.current?.select(selection.current);
    }).catch(() => { /* The illustrated route and native controls remain available. */ });
    return () => {
      cancelled = true;
      trail.current?.dispose();
      trail.current = undefined;
    };
  },[]);

  useEffect(() => {
    selection.current = position;
    trail.current?.select(position);
  },[position]);

  useEffect(() => {
    const frame = viewport.current;
    if (!frame || !enlarged) return;
    const centerSelection = () => {
      const x = frame.scrollWidth * trailStops[position][0] / 100;
      frame.scrollTo({ left: x - frame.clientWidth / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    };
    const observer = new ResizeObserver(centerSelection);
    observer.observe(frame);
    centerSelection();
    return () => observer.disconnect();
  }, [enlarged, position]);

  function counts(value: string) {
    const routines = routinesOn(seasonal, value);
    const entry = backup.days[value];
    return {
      recorded: Boolean(entry?.note.trim() || Object.values(entry?.lifts ?? {}).some(sets => filledSets(sets).length)),
      done: Object.keys(entry?.checks ?? {}).length + routines.filter(entry => entry.checked.includes(value)).length,
      total: (dates.includes(value) ? items(value).length : 0) + routines.length,
    };
  }
  const tally = counts(date);
  const dayIndex = chapter.days.indexOf(date);
  const startIndex = Math.floor(dayIndex / 7) * 7;
  const week = chapter.days.slice(startIndex,startIndex + 7);
  const firstDay = chapter.days[0];
  const lastDay = chapter.days.at(-1)!;
  const currentIndex = chapters.findIndex(entry => entry.days.includes(today));
  const yearRange = [chapters[0].days[0], chapters.at(-1)!.days.at(-1)!];
  // A dated checklist belongs to one civil day. The liturgical observances
  // themselves meet in the evening and can share a printed calendar date.
  const nextStart = chapters[index + 1]?.days[0];
  const liturgicalEnd = nextStart && (chapter.part === 'triduum' || chapter.part === 'lent') ? nextStart : lastDay;
  const dateRange = shortDate.format(new Date(firstDay)) + ' – ' + shortDate.format(new Date(liturgicalEnd));
  const dayObservance = chapter.part === 'triduum'
    ? ['Holy Thursday · Lent until the evening Mass', 'Good Friday', 'Holy Saturday · Easter Vigil tonight'][dayIndex]
    : chapter.part === 'easter' && dayIndex === 0 ? 'Easter Sunday · the Triduum closes this evening'
    : chapter.part === 'easter' && date === lastDay ? 'Pentecost Sunday'
    : chapter.part === 'autumn' && dayIndex === 0 ? 'Feast of Saints Michael, Gabriel and Raphael'
    : undefined;
  const dayName = date === today ? 'Today' : dateLabel(date);
  return <section className="journey-map" aria-label="Liturgical journey" data-enlarged={enlarged}>
    <header className="journey-mast">
      <div className="db-header-copy"><p>Cadence</p><h1 ref={titleRef} tabIndex={-1}>Journey</h1></div>
      <div className="journey-map-controls">
        <div className="journey-year">
          <button type="button" aria-label="Previous liturgical year" disabled={year <= 1}
            onClick={() => onSelect(year === 2 ? '0001-01-01' : adventStart(year-2))}><ChevronLeft aria-hidden="true" size={19} /></button>
          <h2><span className="sr-only">Liturgical year </span>{year}</h2>
          <button type="button" aria-label="Next liturgical year" disabled={year >= 10000}
            onClick={() => onSelect(adventStart(year))}><ChevronRight aria-hidden="true" size={19} /></button>
        </div>
        <button className="journey-scale" type="button" aria-label={enlarged ? 'Fit map to width' : 'Enlarge map'}
          aria-expanded={enlarged} aria-controls="journey-viewport" onClick={() => setEnlarged(!enlarged)}>
          {enlarged ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
        </button>
      </div>
      <p className="journey-year-range">{yearRange.map(value => fullDate.format(new Date(value))).join(' – ')}</p>
    </header>
    <span className="sr-only" id="journey-christmas-scene">In a small stable on the ridge, Mary and Joseph kneel beside the infant Jesus in the manger.</span>
    <div id="journey-viewport" className="journey-viewport" ref={viewport}>
      <div className="journey-trail" role="group" aria-label="Season stops">
        <canvas ref={canvas} aria-hidden="true" />
        {chapters.map((entry, i) => {
          const current = i === currentIndex;
          const name = entry.part === 'winter' ? 'Ordinary Time after Christmas'
            : entry.part === 'summer' ? 'Ordinary Time after Pentecost'
            : entry.part === 'autumn' ? 'Ordinary Time after St. Michael’s Lent' : entry.title;
          const [left, top] = trailStops[entry.position];
          return <button type="button" key={entry.days[0]}
            style={{left: left + '%', top: top + '%'}}
            data-landmark={entry.number === null || undefined} aria-pressed={i === index}
            aria-current={current ? 'location' : undefined}
            aria-label={name}
            aria-describedby={entry.part === 'christmas' ? 'journey-christmas-scene' : undefined}
            onClick={() => {
              if (i !== index) onSelect(current ? today : entry.days[0]);
            }}>
            <span aria-hidden="true">{entry.number ?? (entry.part === 'triduum' ? <Cross size={12} /> : <Leaf size={12} />)}</span>
          </button>;
        })}
      </div>
    </div>
    <div className="journey-chapter" key={`chapter-${firstDay}`} data-date-direction={direction}>
      <ChapterArt art={chapter.art} direction={direction} previous={lastLandscape} onPaint={setLastLandscape} />
      <h3 className="journey-season-caption" aria-live="polite">{chapter.title}<small>{dateRange}</small></h3>
    </div>
    <p className="journey-calendar-note">{chapter.note}</p>
    <SeasonPlan key={firstDay} chapter={chapter} today={today} date={date} data={seasonal} />
    <div className="journey-week">
      <button type="button" aria-label="Previous seven days" disabled={startIndex === 0}
        onClick={() => onSelect(chapter.days[startIndex-7])}><ChevronLeft aria-hidden="true" size={18} /></button>
      <p>{shortDate.format(new Date(week[0]))} – {shortDate.format(new Date(week.at(-1)!))}</p>
      <button type="button" aria-label="Next seven days" disabled={startIndex+7 >= chapter.days.length}
        onClick={() => onSelect(chapter.days[startIndex+7])}><ChevronRight aria-hidden="true" size={18} /></button>
    </div>
    <div className="journey-days" key={week[0]} data-date-direction={direction} aria-label="Days">
      {week.map(value => {
        const { done, total, recorded } = counts(value);
        const upcoming = value > today;
        const status = upcoming ? 'upcoming' : total ? `${done} of ${total} complete` : 'no practices scheduled';
        const progress = upcoming ? undefined : total > 0 && done >= total ? 'complete' : done || recorded ? 'recorded' : undefined;
        return <button type="button" key={value} aria-pressed={date === value}
          aria-current={value === today ? 'date' : undefined}
          aria-label={`${dateLabel(value)}${value === today ? ', today' : ''}, ${status}${recorded && !upcoming ? ', reflection or workout saved' : ''}`}
          data-progress={progress} onClick={() => onSelect(value)}>
          <small>{weekday.format(new Date(value))}</small>
          <strong>{Number(value.slice(-2))}</strong>
          {progress === 'complete' ? <Check size={12} aria-hidden="true" /> :
            progress === 'recorded' ? <Dot size={12} aria-hidden="true" /> : <span aria-hidden="true" />}
        </button>;
      })}
    </div>
    <div className="journey-map-key">
      <span><Circle size={12} aria-hidden="true" /> Today</span>
      <span><Dot size={14} aria-hidden="true" /> Activity saved</span>
      <span><Check size={12} aria-hidden="true" /> Practices complete</span>
    </div>
    <div className="journey-destination">
      <div><strong>{dayName}</strong>{dayObservance && <small className="journey-observance">{dayObservance}</small>}<small>{date > today ? 'Upcoming' : tally.total ? `${tally.done} of ${tally.total} complete` : 'No practices scheduled'}</small></div>
      <button type="button" onClick={onOpen}>Open day <ArrowDown aria-hidden="true" size={16} /></button>
    </div>
    <div className="journey-links">
      <label>Jump to date <input type="date" min="0001-01-01" max="9999-12-31" value={date}
        onChange={event => { if (/^\d{4}-\d{2}-\d{2}$/.test(event.target.value) && event.target.validity.valid) onSelect(event.target.value); }} /></label>
      {date !== today && <button type="button" onClick={() => onSelect(today)}>Find Today</button>}
    </div>
  </section>;
}
