'use client';

import { useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { preload } from 'react-dom';
import { ArrowDown, Check, ChevronDown, ChevronLeft, ChevronRight, Circle, Dot, List, Map as MapIcon } from 'lucide-react';
import { dateLabel, dayProgress, type DaybookRecords } from '../lib/daybook';
import { adventStart, chapterScene, journeyChapters, journeyYear, trailStops, type Chapter } from '../lib/journey';
import type { SeasonalData } from '../lib/season-routines';
import { practiceRelease } from '../lib/season-plan';
import { createJourneyCamera } from './journey-camera';
import JourneyArrival from './journey-arrival';
import { cadenceHaptic } from '../lib/cadence-haptics';
import { feastDay, type Story } from '../lib/celebrations';
import './journey-map.css';
import './journey-stage.css';
import './journey-release.css';


const painting = {
  src: '/images/pilgrim-year.webp',
  srcSet: '/images/pilgrim-year-800.webp 800w, /images/pilgrim-year-1440.webp 1440w, /images/pilgrim-year.webp 3000w',
  sizes: '(min-width: 760px) 418px, (min-width: 680px) 55vw, 100vw',
};

// Give the first visit a head start without competing with Today's artwork.
export function preloadJourney() {
  preload(painting.src, {
    as: 'image', imageSrcSet: painting.srcSet, imageSizes: painting.sizes, fetchPriority: 'low',
  });
}

const weekday = new Intl.DateTimeFormat('en-US', {weekday:'short', timeZone:'UTC'});
const fullDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const shortDate = new Intl.DateTimeFormat('en-US', {month:'short',day:'numeric', timeZone:'UTC'});

function chapterDates(chapter: Chapter, next: Chapter | undefined, today: string) {
  const firstDay = chapter.days[0];
  const lastDay = chapter.days.at(-1)!;
  const releaseDay = practiceRelease(firstDay);
  const releaseLabel = new Date(releaseDay).toLocaleDateString('en-US', {
    month: 'long', day: 'numeric', year: releaseDay.slice(0, 4) === today.slice(0, 4) ? undefined : 'numeric',
    timeZone: 'UTC',
  });
  // The evening observances meet on the same printed date even though each
  // civil day's checklist belongs to a single chapter.
  const end = next && (chapter.part === 'triduum' || chapter.part === 'lent') ? next.days[0] : lastDay;
  const dateRange = shortDate.format(new Date(firstDay)) + ' – ' + shortDate.format(new Date(end));
  return { dateRange, released: today >= releaseDay, releaseLabel, releaseDay };
}

function stopName(entry: Chapter) {
  return entry.part === 'winter' ? 'Ordinary Time after Christmas'
    : entry.part === 'summer' ? 'Ordinary Time after Pentecost'
    : entry.part === 'autumn' ? 'Ordinary Time after St. Michael’s Lent' : entry.title;
}

function Waypoint({ today }: { today: boolean }) {
  const size = today ? 23 : 14;
  return <svg aria-hidden="true" viewBox="0 0 24 24" width={size} height={size} fill="currentColor">
    {today && <path d="M4 4l8 5 8-5-5 8 5 8-8-5-8 5 5-8Z" opacity=".7" />}
    <path d="M12 0C13.4 9.3 14.7 10.6 24 12 14.7 13.4 13.4 14.7 12 24 10.6 14.7 9.3 13.4 0 12 9.3 10.6 10.6 9.3 12 0Z" />
  </svg>;
}

function ChapterArt({ art }: { art: Chapter['art'] }) {
  const [failed, setFailed] = useState(false);
  return <div className="journey-chapter-frame" data-art={art} aria-hidden="true">
    {/* eslint-disable-next-line @next/next/no-img-element -- The offline archive includes these card-sized images. */}
    {!failed && <img src={'/images/journey-' + art + '.webp'} alt="" onError={() => setFailed(true)} />}
  </div>;
}

export default function JourneyMap({titleRef, date, today, records, seasonal, direction, onSelect, onOpen, onStory}: {
  titleRef: RefObject<HTMLHeadingElement | null>; date: string; today: string; records: DaybookRecords; seasonal: SeasonalData;
  direction?: 'next' | 'previous';
  onStory: (story: Story) => void; onSelect: (date: string) => void; onOpen: () => void;
}) {
  const year = journeyYear(date);
  const chapters = useMemo(() => journeyChapters(year), [year]);
  const index = chapters.findIndex(chapter => chapter.days.includes(date));
  const chapter = chapters[index];
  const canvas = useRef<HTMLCanvasElement>(null);
  const plane = useRef<HTMLDivElement>(null);
  const camera = useRef<ReturnType<typeof createJourneyCamera>>(undefined);
  const [list, setList] = useState(false);
  const [phase, setPhase] = useState<'map' | 'travel' | 'scene'>('map');
  const [scene, setScene] = useState<Chapter | null>(null);
  const trip = useRef<string | null>(null);
  const indexTrigger = useRef(false);
  const focusOnArrival = useRef(false);
  const focusOnReturn = useRef(false);
  const viewport = useRef<HTMLDivElement>(null);
  const position = chapter.position;
  const initialPosition = useRef(position);
  const chapterKey = chapter.days[0];
  const stage = useRef<HTMLDivElement>(null);
  function visit(next: number, trigger: HTMLButtonElement) {
    const destination = chapters[next];
    if (!destination) return;
    const key = destination.days[0];
    if (trip.current === key && phase === 'travel') return;
    preload(chapterScene(destination.part), { as: 'image' });
    trip.current = key;
    const previousFocus = document.activeElement;
    if (phase !== 'scene') indexTrigger.current = Boolean(trigger.closest('.journey-index'));
    if (next !== index) onSelect(destination.days.includes(today) ? today : key);
    setPhase('travel');
    function arrive() {
      if (trip.current !== key) return;
      const bounds = plane.current?.getBoundingClientRect();
      const frame = viewport.current?.getBoundingClientRect();
      if (bounds?.width && frame) {
        const [x, y] = trailStops[destination.position];
        stage.current?.style.setProperty('--arrival-x', (bounds.left - frame.left + bounds.width * x / 100) + 'px');
        stage.current?.style.setProperty('--arrival-y', (bounds.top - frame.top + bounds.height * y / 100) + 'px');
      }
      // A map pin becomes inert on arrival. A paging button also loses focus
      // when it reaches the end of the trail and becomes disabled.
      focusOnArrival.current = (document.activeElement === previousFocus ||
        document.activeElement === trigger || document.activeElement === document.body);
      setScene(destination);
      setPhase('scene');
      cadenceHaptic('selection');
    }
    function startTravel() {
      if (trip.current !== key) return;
      stage.current?.style.removeProperty('--arrival-x');
      stage.current?.style.removeProperty('--arrival-y');
      if (camera.current) camera.current.travel(destination.position, arrive);
      else arrive();
    }
    // Returning from a scene first restores the map's dimensions.
    if (phase === 'scene' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      stage.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
      requestAnimationFrame(startTravel);
    } else startTravel();
  }

  function findToday() {
    indexTrigger.current = false;
    setList(false);
    returnToMap(true);
    onSelect(today);
    stage.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  function returnToMap(focusStop = false) {
    trip.current = null;
    focusOnArrival.current = false;
    focusOnReturn.current = focusStop;
    camera.current?.reset(position);
    setScene(null);
    setPhase('map');
  }
  useLayoutEffect(() => {
    if (!viewport.current || !plane.current || !canvas.current) return;
    const controller = createJourneyCamera(plane.current, canvas.current, initialPosition.current);
    camera.current = controller;
    return () => {
      trip.current = null;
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
    if (phase === 'scene') {
      // A lower map pin can be visible while the top of the new painting is offscreen.
      stage.current?.scrollIntoView({ block: 'start', inline: 'nearest', behavior: 'instant' });
      if (!focusOnArrival.current) return;
      focusOnArrival.current = false;
      stage.current?.querySelector<HTMLButtonElement>('[data-journey-back]')?.focus({ preventScroll: true });
    } else if (phase === 'map' && focusOnReturn.current) {
      focusOnReturn.current = false;
      const target = indexTrigger.current || list ? '.journey-index' : '.journey-trail';
      const pin = stage.current?.querySelector<HTMLButtonElement>(target + ' [aria-pressed="true"]');
      if (!pin?.getClientRects().length) {
        plane.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
        return;
      }
      pin?.focus({ preventScroll: true });
      pin?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    }
  }, [phase, scene, list, date]);

  const tally = dayProgress(records, seasonal, date);
  const dayIndex = chapter.days.indexOf(date);
  const startIndex = Math.floor(dayIndex / 7) * 7;
  const week = chapter.days.slice(startIndex,startIndex + 7);
  const lastDay = chapter.days.at(-1)!;
  const dates = chapterDates(chapter, chapters[index + 1], today);
  const { released } = dates;
  const hasDayDetails = released && (tally.total > 0 || tally.recorded);

  const currentIndex = chapters.findIndex(entry => entry.days.includes(today));
  const yearRange = [chapters[0].days[0], chapters.at(-1)!.days.at(-1)!];
  const dayObservance = chapter.part === 'triduum'
    ? ['Holy Thursday · Lent until the evening Mass', 'Good Friday', 'Holy Saturday · Easter Vigil tonight'][dayIndex]
    : chapter.part === 'easter' && dayIndex === 0 ? 'Easter Sunday · the Triduum closes this evening'
    : chapter.part === 'easter' && date === lastDay ? 'Pentecost Sunday'
    : chapter.part === 'autumn' && dayIndex === 0 ? 'Feast of Saints Michael, Gabriel and Raphael'
    : feastDay(chapter, date);
  const dayName = date === today ? 'Today' : dateLabel(date);
  return <section className="journey-map" aria-label="Liturgical journey">
    <div className="journey-stage" ref={stage} data-phase={phase}
      onKeyDown={event => { if (event.key === 'Escape' && phase !== 'map') returnToMap(true); }}>
      <header className="journey-mast">
        <div className="db-header-copy">
          <h1 ref={titleRef} tabIndex={-1}>Journey</h1>
        </div>
        <div className="journey-map-controls">
          {date !== today && <button type="button" className="journey-home" onClick={findToday}
            aria-label="Return to today">Today</button>}
          {phase !== 'scene' && <button type="button" className="journey-switch" disabled={phase === 'travel'}
            aria-label={list ? 'Show map' : 'Show season list'} aria-controls="journey-seasons" onClick={() => setList(!list)}>
            {list ? <MapIcon size={16} /> : <List size={16} />} {list ? 'Map' : 'List'}
          </button>}
          <div className="journey-year">
            <button type="button" aria-label="Previous liturgical year" disabled={year <= 1}
              onClick={() => onSelect(year - 1 === journeyYear(today) ? today : year === 2 ? '0001-01-01' : adventStart(year-2))}><ChevronLeft aria-hidden="true" size={19} /></button>
            <h2 aria-label={'Church year ' + year}><span>Church year</span>{year}</h2>
            <button type="button" aria-label="Next liturgical year" disabled={year >= 10000}
              onClick={() => onSelect(year + 1 === journeyYear(today) ? today : adventStart(year))}><ChevronRight aria-hidden="true" size={19} /></button>
          </div>
        </div>
        <p className="sr-only">{yearRange.map(value => fullDate.format(new Date(value))).join(' – ')}</p>
      </header>
      <div className="journey-surface">
        <div className="journey-theater" data-list={list} ref={viewport} inert={phase === 'scene'}>
          <div id="journey-viewport" className="journey-viewport">
            <div ref={plane} className="journey-trail" role="group" aria-label="Season stops" aria-describedby="journey-description">
              <span className="sr-only" id="journey-description">
                A golden road winds from a snowy Advent chapel to an autumn cathedral by a lake.
                {currentIndex >= 0 && ' Today is in ' + stopName(chapters[currentIndex]) + '.'}
              </span>
              {/* eslint-disable-next-line @next/next/no-img-element -- Local density variants also ship in the offline app. */}
              <img className="journey-painting" alt="" width="3000" height="4500"
                {...painting} decoding="sync" fetchPriority="high" />
              <canvas ref={canvas} width={1} height={1} aria-hidden="true" />
              {chapters.map((entry, i) => {
                const current = i === currentIndex;
                const name = stopName(entry);
                const [left, top] = trailStops[entry.position];
                return <button type="button" key={entry.days[0]}
                  style={{left: left + '%', top: top + '%'}}
                  data-stop={entry.part} aria-pressed={i === index}
                  aria-current={current ? 'location' : undefined}
                  aria-label={name}
                  aria-describedby={'journey-dates-' + entry.part}
                  onClick={event => visit(i, event.currentTarget)}>
                  <span aria-hidden="true"><Waypoint today={current} /></span>
                </button>;
              })}
            </div>
          </div>
          <ol className="journey-index" id="journey-seasons" aria-label="Seasons">{chapters.map((part, i) =>
            <li key={part.days[0]}><button type="button" onClick={e => visit(i, e.currentTarget)}
              aria-pressed={i === index} aria-current={i === currentIndex ? 'location' : undefined}>
              <ChapterArt art={part.art} />
              <span><strong>{stopName(part)}</strong>{i === currentIndex && <> <em>Now</em></>}
                <small id={'journey-dates-' + part.part}>{chapterDates(part, chapters[i + 1], today).dateRange}</small></span>
              <ChevronRight size={17} aria-hidden="true" />
            </button></li>
          )}</ol>
        </div>
        {scene && phase === 'scene' && <div key={scene.days[0]} className="journey-scene-layer">
          <JourneyArrival fromList={list} chapter={scene} onStory={onStory} onBack={() => returnToMap(true)} dateRange={dates.dateRange} released={dates.released} releaseLabel={dates.releaseLabel}
            today={today} date={scene.days.includes(date) ? date : scene.days[0]} seasonal={seasonal} />
        </div>}
      </div>
      <div className="journey-landing">
        <div className="journey-paging">
          <button type="button" aria-label="Previous stop" disabled={index === 0} onClick={event => visit(index - 1, event.currentTarget)}><ChevronLeft size={19} /></button>
          <button type="button" aria-label="Next stop" disabled={index === chapters.length - 1} onClick={event => visit(index + 1, event.currentTarget)}><span className="journey-next-name">{phase === 'scene' && chapters[index + 1]?.title}</span><ChevronRight size={19} /></button>
        </div>
        <button type="button" className="journey-details-link" hidden={phase === 'scene'} onClick={event => visit(index, event.currentTarget)}>
          <span aria-live="polite" aria-atomic="true">
            <strong>{chapter.title}</strong>
            <small>{date === today && <><Waypoint today={false} /> Today · </>}{dates.dateRange}</small>
          </span>
          <span className="journey-enter">Visit <ChevronRight size={14} aria-hidden="true" /></span>
        </button>
      </div>
    </div>
    <details className="journey-browse">
      <summary>Browse days · {shortDate.format(new Date(date))} <ChevronDown size={18} aria-hidden="true" /></summary>
      <div className="journey-week">
        <button type="button" aria-label="Previous seven days" disabled={startIndex === 0}
          onClick={() => onSelect(chapter.days[startIndex-7])}><ChevronLeft aria-hidden="true" size={18} /></button>
        <p>{shortDate.format(new Date(week[0]))} – {shortDate.format(new Date(week.at(-1)!))}</p>
        <button type="button" aria-label="Next seven days" disabled={startIndex+7 >= chapter.days.length}
          onClick={() => onSelect(chapter.days[startIndex+7])}><ChevronRight aria-hidden="true" size={18} /></button>
      </div>
      <div role="group" className="journey-days" key={`week-${week[0]}`} data-date-direction={direction} aria-label="Days">
        {week.map(value => {
          const { done, total, recorded } = dayProgress(records, seasonal, value);
          const upcoming = value > today;
          const status = upcoming ? 'upcoming' : total ? `${done} of ${total} complete` : 'no practices scheduled';
          const progress = upcoming ? undefined : total > 0 && done >= total ? 'complete' : done || recorded ? 'recorded' : undefined;
          return <button type="button" key={value} aria-pressed={date === value}
            aria-current={value === today ? 'date' : undefined}
            aria-label={`${dateLabel(value)}${value === today ? ', today' : ''}, ${status}${recorded && !upcoming ? ', activity saved' : ''}`}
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
    <div className="journey-destination">
      <div><strong>{dayName}</strong>
        {dayObservance && <small className="journey-observance">{dayObservance}</small>}
        {released && tally.total > 0 && <small>{date > today ? 'Upcoming' : `${tally.done} of ${tally.total} complete`}</small>}
      </div>
      {hasDayDetails && <button type="button" aria-controls="journey-day-heading" onClick={onOpen}>
        View {shortDate.format(new Date(date))} {tally.total > 0 ? 'checklist' : 'activity'} <ArrowDown aria-hidden="true" size={16} />
      </button>}
      {!hasDayDetails && !dayObservance && <small>{released ? 'No practices for this day' : 'Practices open ' + dates.releaseLabel}</small>}
    </div>
  </section>;
}
