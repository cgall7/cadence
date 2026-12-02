'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { ArrowDown, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, Circle, Cross, Dot, Leaf, Maximize2, Minimize2 } from 'lucide-react';
import { dateLabel, dayProgress, type Backup } from '../lib/daybook';
import { adventStart, journeyChapters, journeyYear, trailStops, type Chapter } from '../lib/journey';
import type { SeasonalData } from '../lib/season-routines';
import { practiceRelease } from '../lib/season-plan';
import { createJourneyCamera } from './journey-camera';
import JourneyArrival from './journey-arrival';
import { cadenceHaptic } from '../lib/cadence-haptics';
import SeasonPlan from './season-plan';
import './journey-map.css';
import './journey-stage.css';
import './journey-release.css';


const weekday = new Intl.DateTimeFormat('en-US', {weekday:'short', timeZone:'UTC'});
const fullDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const shortDate = new Intl.DateTimeFormat('en-US', {month:'short',day:'numeric', timeZone:'UTC'});

function ChapterArt({ art }: { art: Chapter['art'] }) {
  const [failed, setFailed] = useState(false);
  return <div className="journey-chapter-frame" data-art={art} aria-hidden="true">
    {/* eslint-disable-next-line @next/next/no-img-element -- The offline archive includes these card-sized images. */}
    {!failed && <img src={'/images/journey-' + art + '.webp'} alt="" onError={() => setFailed(true)} />}
  </div>;
}

export default function JourneyMap({titleRef, date, today, backup, seasonal, direction, onSelect, onOpen}: {
  titleRef: RefObject<HTMLHeadingElement | null>; date: string; today: string; backup: Backup; seasonal: SeasonalData;
  direction?: 'next' | 'previous';
  onSelect: (date: string) => void; onOpen: () => void;
}) {
  const year = journeyYear(date);
  const chapters = useMemo(() => journeyChapters(year), [year]);
  const index = chapters.findIndex(chapter => chapter.days.includes(date));
  const chapter = chapters[index];
  const canvas = useRef<HTMLCanvasElement>(null);
  const plane = useRef<HTMLDivElement>(null);
  const camera = useRef<ReturnType<typeof createJourneyCamera>>(undefined);
  const [phase, setPhase] = useState<'map' | 'travel' | 'scene'>('map');
  const [scene, setScene] = useState<Chapter | null>(null);
  const trip = useRef<string | null>(null);
  const focusOnReturn = useRef(false);
  const viewport = useRef<HTMLDivElement>(null);
  const [enlarged, setEnlarged] = useState(true);
  const position = chapter.position;
  const initialPosition = useRef(position);
  const chapterKey = chapter.days[0];
  const drag = useRef<{ x: number; left: number } | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  function resetTilt() {
    stage.current?.style.removeProperty('--map-tilt');
    stage.current?.style.removeProperty('--map-pitch');
  }
  function visit(next: number) {
    const destination = chapters[next];
    if (!destination) return;
    const key = destination.days[0];
    trip.current = key;
    const focusedOnMap = viewport.current?.contains(document.activeElement);
    if (next !== index) onSelect(destination.days.includes(today) ? today : key);
    setPhase('travel');
    resetTilt();
    function arrive() {
      if (trip.current !== key) return;
      const bounds = plane.current?.getBoundingClientRect();
      const frame = viewport.current?.getBoundingClientRect();
      if (bounds && frame) {
        const [x, y] = trailStops[destination.position];
        stage.current?.style.setProperty('--arrival-x', (bounds.left - frame.left + bounds.width * x / 100) + 'px');
        stage.current?.style.setProperty('--arrival-y', (bounds.top - frame.top + bounds.height * y / 100) + 'px');
      }
      setScene(destination);
      setPhase('scene');
      cadenceHaptic('selection');
      if (focusedOnMap && viewport.current?.contains(document.activeElement)) {
        requestAnimationFrame(() => stage.current?.querySelector<HTMLButtonElement>('[data-journey-back]')?.focus({ preventScroll: true }));
      }
    }
    if (camera.current) camera.current.travel(destination.position, arrive);
    else arrive();
  }

  function returnToMap(focusStop = false) {
    trip.current = null;
    focusOnReturn.current = focusStop;
    camera.current?.reset(position);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) setScene(null);
    setPhase('map');
  }
  function openDetails() {
    const details = document.getElementById('journey-season-details');
    details?.focus({ preventScroll: true });
    details?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }
  useLayoutEffect(() => {
    if (!viewport.current || !plane.current || !canvas.current) return;
    const controller = createJourneyCamera(viewport.current, plane.current, canvas.current, initialPosition.current);
    camera.current = controller;
    return () => {
      controller.dispose();
      camera.current = undefined;
    };
  }, []);

  useLayoutEffect(() => {
    // Browsing a calendar date or another liturgical year moves directly to its map.
    if (trip.current === chapterKey) return;
    trip.current = null;
    camera.current?.reset(position);
    setPhase('map');
    setScene(null);
  }, [chapterKey, position]);

  useLayoutEffect(() => {
    if (phase !== 'map' || !focusOnReturn.current) return;
    focusOnReturn.current = false;
    plane.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus({ preventScroll: true });
  }, [phase]);

  useEffect(() => {
    const frame = viewport.current;
    if (!frame || !enlarged || phase !== 'map') return;
    const centerSelection = () => {
      if (trip.current) return;
      const x = frame.scrollWidth * trailStops[position][0] / 100;
      frame.scrollTo({ left: x - frame.clientWidth / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    };
    // Lean the illustrated sheet a little as the phone's native pan moves it.
    // Leave vertical scrolling and pinch gestures entirely to the browser.
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let previousLeft = frame.scrollLeft;
    let settle: ReturnType<typeof setTimeout>;
    function followPan() {
      const left = viewport.current?.scrollLeft ?? previousLeft;
      const lean = Math.max(-1.8, Math.min(1.8, (left - previousLeft) / 8));
      previousLeft = left;
      if (reduced.matches) return;
      stage.current?.style.setProperty('--map-tilt', lean + 'deg');
      clearTimeout(settle);
      settle = setTimeout(resetTilt, 120);
    }
    frame.addEventListener('scroll', followPan, { passive: true });
    const observer = new ResizeObserver(centerSelection);
    observer.observe(frame);
    centerSelection();
    return () => {
      observer.disconnect();
      frame.removeEventListener('scroll', followPan);
      clearTimeout(settle);
      resetTilt();
    };
  }, [enlarged, position, phase]);

  const tally = dayProgress(backup, seasonal, date);
  const dayIndex = chapter.days.indexOf(date);
  const startIndex = Math.floor(dayIndex / 7) * 7;
  const week = chapter.days.slice(startIndex,startIndex + 7);
  const firstDay = chapter.days[0];
  const lastDay = chapter.days.at(-1)!;
  const releaseDay = practiceRelease(firstDay);
  const released = today >= releaseDay;
  const releaseLabel = new Date(releaseDay).toLocaleDateString('en-US', {
    month: 'long', day: 'numeric', year: releaseDay.slice(0, 4) === today.slice(0, 4) ? undefined : 'numeric',
    timeZone: 'UTC',
  });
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
    <div className="journey-stage" ref={stage} data-phase={phase}
      onKeyDown={event => { if (event.key === 'Escape' && phase !== 'map') returnToMap(true); }}>
      <header className="journey-mast">
        <div className="db-header-copy"><h1 ref={titleRef} tabIndex={-1}>Journey</h1></div>
        <div className="journey-map-controls">
          <div className="journey-year">
            <button type="button" aria-label="Previous liturgical year" disabled={year <= 1}
              onClick={() => onSelect(year === 2 ? '0001-01-01' : adventStart(year-2))}><ChevronLeft aria-hidden="true" size={19} /></button>
            <h2><span className="sr-only">Liturgical year </span>{year}</h2>
            <button type="button" aria-label="Next liturgical year" disabled={year >= 10000}
              onClick={() => onSelect(adventStart(year))}><ChevronRight aria-hidden="true" size={19} /></button>
          </div>
          {phase !== 'scene' && <button className="journey-scale" type="button" aria-label={enlarged ? 'Show full map' : 'Explore map up close'}
            aria-expanded={enlarged} aria-controls="journey-viewport" onClick={() => { returnToMap(); setEnlarged(!enlarged); }}>
            {enlarged ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
          </button>}
        </div>
        <p className="sr-only">{yearRange.map(value => fullDate.format(new Date(value))).join(' – ')}</p>
      </header>
      <span className="sr-only" id="journey-christmas-scene">In a small stable on the ridge, Mary and Joseph kneel beside the infant Jesus in the manger.</span>
      <div className="journey-theater">
        <div id="journey-viewport" className="journey-viewport" ref={viewport} inert={phase === 'scene'}
          onPointerDown={event => {
            if (phase !== 'map' || event.pointerType !== 'mouse' || event.button !== 0 || (event.target as Element).closest('button')) return;
            drag.current = { x: event.clientX, left: event.currentTarget.scrollLeft };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={event => {
            if (phase !== 'map') return;
            const frame = event.currentTarget;
            if (drag.current) frame.scrollLeft = drag.current.left + drag.current.x - event.clientX;
            if (event.pointerType !== 'mouse') return;
            const bounds = frame.getBoundingClientRect();
            stage.current?.style.setProperty('--map-tilt', ((event.clientX - bounds.left) / bounds.width - .5) * 2 + 'deg');
            stage.current?.style.setProperty('--map-pitch', (.5 - (event.clientY - bounds.top) / bounds.height) * 2 + 'deg');
          }}
          onLostPointerCapture={() => { drag.current = null; resetTilt(); }}
          onPointerLeave={resetTilt}>
          <div ref={plane} className="journey-trail" role="group" aria-label="Season stops">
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
                onClick={() => visit(i)}>
                <span aria-hidden="true">{entry.number ?? (entry.part === 'triduum' ? <Cross size={12} /> : <Leaf size={12} />)}</span>
              </button>;
            })}
          </div>
        </div>
        {scene && <div key={scene.days[0]} className="journey-scene-layer" data-leaving={phase !== 'scene' || undefined}
          inert={phase !== 'scene'} onAnimationEnd={event => {
            if (phase !== 'scene' && event.animationName === 'journey-leave-scene') setScene(null);
          }}>
          <JourneyArrival chapter={scene} onBack={() => returnToMap(true)} />
        </div>}
      </div>
      <div className="journey-landing">
        <div className="journey-paging">
          <button type="button" aria-label="Previous stop" disabled={index === 0} onClick={() => visit(index - 1)}><ChevronLeft size={19} /></button>
          <button type="button" aria-label="Next stop" disabled={index === chapters.length - 1} onClick={() => visit(index + 1)}><ChevronRight size={19} /></button>
        </div>
        <button type="button" className="journey-details-link" aria-controls="journey-season-details" onClick={openDetails}>
          <ChapterArt key={chapter.art} art={chapter.art} />
          <span aria-live="polite"><strong>{chapter.title}</strong><small>{released ? 'Season details' : 'Coming soon'} <ArrowDown size={13} aria-hidden="true" /></small></span>
        </button>
      </div>
    </div>
    <section id="journey-season-details" tabIndex={-1} aria-labelledby="journey-details-title">
      <div className="journey-postcard">
        <ChapterArt key={chapter.art} art={chapter.art} />
        <div className="journey-postcard-copy">
          <h2 id="journey-details-title">{chapter.title}</h2>
          <p className="journey-details-dates">{dateRange}</p>
          <p className="journey-details-note">{chapter.note}</p>
        </div>
        {!released && <div className="journey-release">
          <CalendarDays size={21} strokeWidth={1.5} aria-hidden="true" />
          <div><small>Coming soon</small><p>Practices open <time dateTime={releaseDay}>{releaseLabel}</time></p></div>
        </div>}
      </div>
      {released && <SeasonPlan key={firstDay} chapter={chapter} today={today} date={date} data={seasonal} />}
    </section>
    <details className="journey-browse">
      <summary>Browse days <ChevronDown size={18} aria-hidden="true" /></summary>
      <div className="journey-week">
        <button type="button" aria-label="Previous seven days" disabled={startIndex === 0}
          onClick={() => onSelect(chapter.days[startIndex-7])}><ChevronLeft aria-hidden="true" size={18} /></button>
        <p>{shortDate.format(new Date(week[0]))} – {shortDate.format(new Date(week.at(-1)!))}</p>
        <button type="button" aria-label="Next seven days" disabled={startIndex+7 >= chapter.days.length}
          onClick={() => onSelect(chapter.days[startIndex+7])}><ChevronRight aria-hidden="true" size={18} /></button>
      </div>
      <div className="journey-days" key={`week-${week[0]}`} data-date-direction={direction} aria-label="Days">
        {week.map(value => {
          const { done, total, recorded } = dayProgress(backup, seasonal, value);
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
      <div className="journey-links">
        <label>Jump to date <input type="date" min="0001-01-01" max="9999-12-31" value={date}
          onChange={event => { if (/^\d{4}-\d{2}-\d{2}$/.test(event.target.value) && event.target.validity.valid) onSelect(event.target.value); }} /></label>
        {date !== today && <button type="button" onClick={() => onSelect(today)}>Find Today</button>}
      </div>
    </details>
    {(dayObservance || (released && tally.total > 0)) && <div className="journey-destination">
      <div><strong>{dayName}</strong>
        {dayObservance && <small className="journey-observance">{dayObservance}</small>}
        {released && tally.total > 0 && <small>{date > today ? 'Upcoming' : `${tally.done} of ${tally.total} complete`}</small>}
      </div>
      {released && tally.total > 0 && <button type="button" aria-controls="journey-day-heading" onClick={onOpen}>
        View {shortDate.format(new Date(date))} checklist <ArrowDown aria-hidden="true" size={16} />
      </button>}
    </div>}
  </section>;
}
