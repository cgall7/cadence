'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { cadenceHaptic } from '@/lib/cadence-haptics';
import { savedCheckFeedback } from './check-feedback';
import { ChartNoAxesColumn, Check, ChevronDown, ChevronLeft, ChevronRight, CircleDot, Dumbbell, Footprints, Leaf, Mountain, Route, Sunrise, Trees } from 'lucide-react';
import { actions, foodReminder } from '../lib/advent-content';
import { registerPwa } from '../lib/pwa';
import { journeyChapters, journeyYear } from '../lib/journey';
import { followingPlan, practiceRelease } from '../lib/season-plan';
import { affectsSeasonalRoutines, emptySeasonal, readSeasonalRoutines, seasonalChanged } from '../lib/season-routines';
import { nextEasternMidnight } from '../lib/civil-date';
import SeasonalRoutines from './season-routines';
import { liturgicalSeasonForDate, michaelDay, seasonNames } from '../lib/liturgical-season';
import {
  categories, dayProgress, dateLabel, dateObject, dates, easternDate, emptyDay,
  first, items, last, plan, shiftTrainingDate, totals, trainingWeek,
  type Day, type DaybookRecords,
} from '../lib/daybook';
import { affectsDaybook, changeDay, readDaybook } from '../lib/daybook-storage';
import { DevotionRibbon, SeasonArt } from './season-art';
import JourneyMap from './journey-map';
import LifetimeJourney from './lifetime-journey';
import './daybook.css';
import './daybook-motion.css';

const views = ['Today', 'Calendar', 'Training', 'Progress'] as const;
const viewIcons = { Today: Sunrise, Calendar: Route, Training: Footprints, Progress: ChartNoAxesColumn };
type View = typeof views[number];
type TrainingOrigin = { view: 'Today' | 'Calendar'; date: string; scroll: number };
const movementIcons = { rest: Leaf, game: CircleDot, strength: Dumbbell, outdoors: Trees, incline: Mountain };
const shortDay = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' });
const shortDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

export default function Daybook() {
  const [view, setView] = useState<View>('Today');
  const [today, setToday] = useState(first);
  const [selected, setSelected] = useState<string | null>(null);
  const [records, setRecords] = useState<DaybookRecords>({ days: {} });
  const [seasonal, setSeasonal] = useState(emptySeasonal);
  const [seasonalError, setSeasonalError] = useState(false);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState('');
  const [noteDraft, setNoteDraft] = useState<{ date: string; value: string }>();
  const [michael, setMichael] = useState(false);

  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [direction, setDirection] = useState<'next' | 'previous' | undefined>();
  const [origin, setOrigin] = useState<TrainingOrigin | null>(null);
  const [tabDirection, setTabDirection] = useState<'forward' | 'back'>();
  const challengeHeading = useRef<HTMLHeadingElement>(null);
  const movementLink = useRef<HTMLButtonElement>(null);
  const journeyDay = useRef<HTMLHeadingElement>(null);
  const pageTitle = useRef<HTMLHeadingElement>(null);
  const pendingNavigation = useRef<{ top: number; returnToMovement?: boolean; openDay?: boolean } | null>(null);

  useLayoutEffect(() => {
    const pending = pendingNavigation.current;
    if (!pending) return;
    pendingNavigation.current = null;
    if (pending.openDay) {
      focusJourneyDay();
      if (journeyDay.current?.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        journeyDay.current.animate([
          { opacity: .55, transform: 'translateY(6px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ], { duration: 240, easing: 'ease-out' });
      }
      return;
    }
    const target = pending.returnToMovement ? movementLink.current : pageTitle.current;
    target?.focus({ preventScroll: true });
    window.scrollTo({ top: pending.top, behavior: 'instant' });
  }, [view]);

  useEffect(() => {
    let timer: number;
    function syncDate() {
      window.clearTimeout(timer);
      const now = new Date();
      setToday(easternDate(now));
      timer = window.setTimeout(syncDate, nextEasternMidnight(now) - now.getTime());
    }
    function syncSeasonal() {
      try {
        setSeasonal(readSeasonalRoutines());
        setSeasonalError(false);
      } catch { setSeasonalError(true); }
    }
    function syncRecords() {
      try {
        setRecords(readDaybook(localStorage));
        setReady(true);
      } catch {
        setReady(false);
        setStatus('Saved entries could not be opened.');
      }
    }
    function syncDevotion() {
      try { setMichael(localStorage.getItem('cadence.michael') === 'true'); }
      catch { setMichael(false); }
    }
    function syncStorage(event: StorageEvent) {
      if (event.storageArea !== localStorage) return;
      if (affectsDaybook(event.key)) syncRecords();
      if (affectsSeasonalRoutines(event.key)) syncSeasonal();
      if (event.key === null || event.key === 'cadence.michael') syncDevotion();
    }
    if (process.env.NODE_ENV === 'production') void registerPwa();
    syncDate();
    syncRecords();
    syncSeasonal();
    syncDevotion();
    window.addEventListener('focus', syncDate);
    document.addEventListener('visibilitychange', syncDate);
    window.addEventListener('storage', syncStorage);
    window.addEventListener(seasonalChanged, syncSeasonal);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('focus', syncDate);
      document.removeEventListener('visibilitychange', syncDate);
      window.removeEventListener('storage', syncStorage);
      window.removeEventListener(seasonalChanged, syncSeasonal);
    };
  }, []);

  const date = view === 'Calendar' || view === 'Training' ? selected ?? today : today;
  const year = journeyYear(date);
  const chapters = useMemo(() => journeyChapters(year), [year]);
  const chapter = chapters.find(entry => entry.days.includes(date))!;
  const tally = dayProgress(records, seasonal, date);
  const hasChecklist = today >= practiceRelease(chapter.days[0]) && (tally.total > 0 || tally.recorded);
  const index = dates.indexOf(date);
  const withinAdvent = index >= 0;
  const summary = view === 'Today' && !withinAdvent;
  const themeDate = summary || view === 'Progress' ? today : date;
  const liturgy = liturgicalSeasonForDate(themeDate);
  const season = liturgy === 'triduum' ? 'lent' : liturgy;
  const devotion = michaelDay(themeDate);
  const heading = view === 'Calendar' ? 'Journey' : summary ? seasonNames[liturgy] : view !== 'Today' ? view :
    date === first ? 'First Sunday of Advent' : date === '2026-12-13' ? 'Gaudete Sunday' : 'Advent';
  const day = records.days[date] ?? emptyDay;
  const schedule = plan(date);
  const editable = ready && date <= today;
  const showAdventProgress = view === 'Progress' || (summary && today > last);

  function navigate(next: View, day?: string) {
    if (next !== view) {
      pendingNavigation.current = { top: 0 };
      setTabDirection(views.indexOf(next) > views.indexOf(view) ? 'forward' : 'back');
    }
    setOrigin(null);
    setDirection(undefined);
    if (next === 'Today') setSelected(null);
    else if (next === 'Training') setSelected(day ?? null);
    else if (day) setSelected(day);
    setView(next);
  }

  function chooseDate(next: string) {
    if (next === date) return;
    cadenceHaptic('selection');
    setDirection(next > date ? 'next' : 'previous');
    setSelected(next);
  }

  function openTraining() {
    if (view !== 'Today' && view !== 'Calendar') return;
    cadenceHaptic('selection');
    navigate('Training', date);
    setOrigin({ view, date, scroll: window.scrollY });
  }

  function focusJourneyDay() {
    journeyDay.current?.focus({ preventScroll: true });
    journeyDay.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  function openRecordedDay(value: string) {
    cadenceHaptic('selection');
    navigate('Calendar', value);
    pendingNavigation.current = { top: 0, openDay: true };
  }

  function returnToTrainingOrigin() {
    if (!origin) return;
    navigate(origin.view, origin.date);
    pendingNavigation.current = { top: origin.scroll, returnToMovement: true };
  }

  async function update(change: (day: Day) => Day) {
    if (!editable || date > easternDate()) return;
    try {
      const saved = await changeDay(localStorage, date, change, navigator.locks);
      setRecords(current => ({ days: { ...current.days, [date]: saved } }));
      setStatus('');
      return true;
    } catch {
      setStatus('This change could not be saved on this device.');
    }
  }

  async function check(id: string, input: HTMLInputElement) {
    const { checked } = input;
    const saved = await update(current => {
      const checks = { ...current.checks };
      if (checked) checks[id] = true;
      else delete checks[id];
      return { ...current, checks };
    });
    if (saved) savedCheckFeedback(input, checked);
  }

  async function changeNote(value: string) {
    const draft = { date, value };
    setNoteDraft(draft);
    await update(current => ({ ...current, note: value }));
    setNoteDraft(current => current === draft ? undefined : current);
  }

  function row(id: string, title: string, detail?: string) {
    return (
      <label className="db-row">
        <input type="checkbox" checked={Boolean(day.checks[id])} disabled={!editable}
          onChange={event => check(id, event.currentTarget)} />
        <span><strong>{title}</strong>{detail && <small>{detail}</small>}</span>
      </label>
    );
  }

  const checklist = (view === 'Today' || view === 'Calendar') && withinAdvent && (
    <>
      {date > today && <p>Preview · Available on {dateLabel(date)}</p>}
      {view === 'Today' && dates.some(value => value < date && records.days[value]) &&
        !records.days[dates[index - 1]] && <p>Pick up with your next practice</p>}
      {view !== 'Today' && <section className="db-card db-feature">
        <h2>Today’s Advent action</h2>
        {row('action', actions[date])}
      </section>}
      <div className="db-groups">
      {categories.map(category => {
        const entries = items(date).filter(item => item.category === category && item.id !== 'action');
        const groupId = 'db-group-' + category.toLowerCase();
        const isExpanded = Boolean(expanded[category]);
        return (
          <section className="db-checklist" key={category}>
            <h2><button className="db-group-toggle" type="button" aria-expanded={isExpanded}
              aria-controls={groupId} onClick={() => setExpanded(current => ({ ...current, [category]: !isExpanded }))}>
              <span>{category}</span>
              <small className="db-group-count">{entries.filter(item => day.checks[item.id]).length} of {entries.length}</small>
              <ChevronDown className="db-group-chevron" size={16} aria-hidden="true" />
            </button></h2>
            <div className="db-group-content" id={groupId} hidden={!isExpanded}>
            {entries.map(item => (
              <div key={item.id}>
                {row(item.id, item.id === 'movement' ? schedule.title : item.title,
                  item.id === 'hallow' ? `Session ${index} of 25` : undefined)}
                <details className="db-practice-details">
                  <summary>Instructions <span className="sr-only">for {item.title}</span></summary>
                  <p>{item.id === 'movement' ? schedule.detail : item.detail}</p>
                </details>
                {item.id === 'hallow' && <a href="https://hallow.com/blog/pray25/" target="_blank" rel="noreferrer">Open Hallow</a>}

                {item.id === 'movement' && <button ref={movementLink} onClick={openTraining}>
                  View movement challenge
                </button>}
                {item.id === 'examen' && <details className="db-practice-details">
                  <summary>Private reflection</summary>
                  <textarea aria-label="Private reflection (optional)" disabled={!editable} maxLength={10000}
                    value={noteDraft?.date === date ? noteDraft.value : day.note}
                    onChange={event => void changeNote(event.target.value)} />
                </details>}
              </div>
            ))}
            {category === 'Physical' && <p>{foodReminder}</p>}
            </div>
          </section>
        );
      })}
      </div>
      {date === first && <p className="db-availability">Hallow starts tomorrow</p>}
    </>
  );

  const week = view === 'Training' ? trainingWeek(date) : [];
  const previousWeek = view === 'Training' ? shiftTrainingDate(date, -7) : null;
  const nextWeek = view === 'Training' ? shiftTrainingDate(date, 7) : null;
  const MovementIcon = movementIcons[schedule.kind];

  function selectChallenge(value: string) {
    chooseDate(value);
    challengeHeading.current?.focus({ preventScroll: true });
    challengeHeading.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }

  const trainingView = view === 'Training' && (
    <>
      <section className="db-card db-training" aria-labelledby="movement-challenge">
        <div className="db-challenge-heading">
          <div>
            <p className="db-movement-caption">{date === today ? 'Today’s movement' : 'Daily movement'}</p>
            <h2 ref={challengeHeading} id="movement-challenge" tabIndex={-1}>{schedule.title}</h2>
          </div>
          <span className="db-movement-icon"><MovementIcon aria-hidden="true" /></span>
        </div>
        <p className="db-movement-brief">{schedule.detail}</p>
        <label className="db-row db-challenge-check">
          <input type="checkbox" checked={Boolean(day.checks.movement)} disabled={!editable}
            aria-label={'Complete movement challenge: ' + schedule.title}
            onChange={event => check('movement', event.currentTarget)} />
          <span>{date > today ? 'Opens ' + shortDate.format(dateObject(date)) :
            day.checks.movement ? 'Challenge complete' : 'Mark complete'}</span>
        </label>
        {origin && <button className="db-training-return" type="button" onClick={returnToTrainingOrigin}>
          Back to {origin.view === 'Calendar' ? 'Journey' : origin.view}
        </button>}
      </section>
      <section className="db-training-week" aria-labelledby="movement-week">
        <div className="db-week-heading">
          <div><h2 id="movement-week">Weekly movement</h2>
            <p>{shortDate.format(dateObject(week[0]))} – {shortDate.format(dateObject(week[week.length - 1]))}</p>
          </div>
          <div className="db-week-arrows">
            <button type="button" aria-label="Previous week" disabled={!previousWeek}
              onClick={() => previousWeek && chooseDate(previousWeek)}><ChevronLeft aria-hidden="true" /></button>
            <button type="button" aria-label="Next week" disabled={!nextWeek}
              onClick={() => nextWeek && chooseDate(nextWeek)}><ChevronRight aria-hidden="true" /></button>
          </div>
        </div>
        <ul className="db-challenge-list">{week.map(value => {
          const activity = plan(value);
          const completed = Boolean(records.days[value]?.checks.movement);
          const Icon = completed ? Check : movementIcons[activity.kind];
          return <li key={value}><button type="button" aria-current={value === date ? 'true' : undefined}
            data-complete={completed} onClick={() => selectChallenge(value)}
            aria-label={dateLabel(value) + ', ' + activity.title + (completed ? ', complete' : '')}>
            <span className="db-week-icon"><Icon aria-hidden="true" /></span>
            <time dateTime={value}>{shortDay.format(dateObject(value))} {Number(value.slice(-2))}</time>
            <strong>{activity.title}</strong>
            <ChevronRight className="db-week-chevron" size={14} aria-hidden="true" />
          </button></li>;
        })}</ul>
      </section>
    </>
  );

  const elapsed = showAdventProgress ? dates.filter(value => value <= today) : [];
  const liftHistory = elapsed.flatMap(value => Object.entries(records.days[value]?.lifts ?? {}).flatMap(([exercise, sets]) => {
    const saved = sets.filter(set => set.weight || set.reps);
    return saved.length ? [{ date: value, exercise, sets: saved }] : [];
  }));
  const progress = showAdventProgress ? totals(records, today) : null;
  const progressView = progress && (
    <section className="db-card db-progress">
      <h2>{today > last ? 'Advent season summary' : 'Advent progress'}</h2>
      <p className="db-progress-total"><strong>{progress.done}</strong> of {progress.planned} check-ins</p>
      <ul className="db-progress-breakdown">{categories.map(category => {
        const count = totals(records, today, category);
        return <li key={category}>
          <span>{category}</span><small>{count.done} of {count.planned}</small>
          <progress max={count.planned || 1} value={count.done} aria-label={category} />
        </li>;
      })}</ul>
      <div className="db-progress-stats">
      <p>Hallow Pray25 · {elapsed.filter(value => records.days[value]?.checks.hallow).length} of 25 sessions</p>
      <p>Movement · {elapsed.filter(value => records.days[value]?.checks.movement).length} of {elapsed.length} planned days, including rest</p>
      <p>Partial days · {elapsed.filter(value => {
        const count = Object.keys(records.days[value]?.checks ?? {}).length;
        return count > 0 && count < items(value).length;
      }).length}</p>
      </div>
      {liftHistory.length > 0 && <details><summary>Saved lift history</summary>
        <ul>{liftHistory.map(({ date: value, exercise, sets }) => <li key={value + exercise}>
          <strong>{exercise}</strong> · {dateLabel(value)}
          <p>{sets.map(set => [set.weight && set.weight + ' lb', set.reps && set.reps + ' reps'].filter(Boolean).join(' × ')).join(', ')}</p>
        </li>)}</ul>
      </details>}
      {today > last && <button onClick={() => navigate('Calendar', last)}>Review Advent history</button>}
    </section>
  );

  const devotionRibbon = michael && devotion !== null && <DevotionRibbon day={devotion}>
    <p>A Franciscan devotion in preparation for the feast of St. Michael.</p>
  </DevotionRibbon>;

  return (
    <main className="db-shell" data-season={season} data-view={view.toLowerCase()}>
      {view !== 'Calendar' && <header className="db-header">
        <div className="db-header-copy">
          <p>Cadence</p>
          <h1 ref={pageTitle} tabIndex={-1}>{heading}</h1>
          <p key={themeDate} className="db-header-date" data-date-direction={direction}>
            <time dateTime={themeDate}>{dateLabel(themeDate)}</time>
            {withinAdvent && themeDate === date && ` · Advent day ${index + 1}`}
          </p>
        </div>
        {season !== 'advent' && view !== 'Today' && <div className="db-header-art">
          <SeasonArt season={season} />
        </div>}
      </header>}
      {view === 'Today' && <>
        {withinAdvent && !summary && <section className="db-today-practice db-hero-action" aria-labelledby="today-action">
          <p className="db-practice-caption">Today’s Advent action</p>
          <h2 id="today-action">{actions[date]}</h2>
          <label className="db-row db-challenge-check">
            <input type="checkbox" disabled={!editable} checked={Boolean(day.checks.action)}
              aria-label={'Complete practice: ' + actions[date]} onChange={event => check('action', event.currentTarget)} />
            <span>{date > today ? 'Opens ' + shortDate.format(dateObject(date)) : day.checks.action ? 'Practice complete' : 'Mark complete'}</span>
          </label>
        </section>}
        {devotionRibbon}
        {tally.total > 0 && <div className="db-practices-heading"><h2>Daily practices</h2>
          <small aria-live="polite">{tally.done} of {tally.total} complete</small>
        </div>}
        <SeasonalRoutines data={seasonal} date={today} today={today} />
        {!summary && checklist}
        {ready && !seasonalError && !followingPlan(seasonal, chapter) && <button type="button" className="db-open-journey" onClick={() => {
          cadenceHaptic('selection');
          navigate('Calendar', today);
        }}>
          Set up {chapter.title}
        </button>}
        {summary && today > last && <details className="db-card db-progress-tools"><summary>Advent 2026 history</summary>{progressView}</details>}
      </>}
      {view === 'Calendar' && <div className="db-journey">
        <JourneyMap titleRef={pageTitle} date={date} today={today} records={records} seasonal={seasonal} direction={direction} onSelect={chooseDate} onOpen={() => {
          cadenceHaptic('selection');
          focusJourneyDay();
        }} />
        {devotionRibbon}
        {hasChecklist && <section aria-labelledby="journey-day-heading">
          <h2 id="journey-day-heading" ref={journeyDay} tabIndex={-1}>{dateLabel(date)}</h2>
          <SeasonalRoutines data={seasonal} date={date} today={today} />
          {withinAdvent && <div className="db-calendar-day" data-date-direction={direction} key={date}>{checklist}</div>}
          {!withinAdvent && day.checks.movement && <section className="db-card">
            <h3>Movement recorded</h3>
            <p>{schedule.title}</p>
            <button ref={movementLink} type="button" onClick={openTraining}>View movement challenge</button>
          </section>}
        </section>}
      </div>}
      {(view === 'Training' || view === 'Progress') && devotionRibbon}
      {view === 'Training' && trainingView}
      {view === 'Progress' && <>
        <LifetimeJourney records={records} seasonal={seasonal} today={today} onOpenDay={openRecordedDay} onOpenToday={() => navigate('Today')} />
        <details className="db-card db-progress-tools">
          <summary>Advent stats{liftHistory.length > 0 && ' and lift history'}</summary>
          {progressView}
        </details>
        <details className="db-card db-progress-tools">
          <summary>Manage seasonal practices</summary>
          <SeasonalRoutines data={seasonal} date={today} today={today} manage />
        </details>
      </>}
      {seasonalError && <p role="alert">Your saved seasonal practices could not be opened.</p>}
      <p role="status">{status}</p>
      <nav className="db-nav" aria-label="Daybook">
        <span className="db-tab-highlight" aria-hidden="true" style={{ '--db-tab-index': views.indexOf(view) } as CSSProperties}>
          <span key={view} className="db-tab-surface" data-travel={tabDirection} />
        </span>
        {views.map(next => {
          const Icon = viewIcons[next];
          return <button key={next} aria-current={view === next ? 'page' : undefined}
            onClick={() => {
              if (next === view) return;
              cadenceHaptic('selection');
              navigate(next);
            }}><Icon size={21} aria-hidden="true" /><span>{next === 'Calendar' ? 'Journey' : next}</span></button>;
        })}
      </nav>
    </main>
  );
}
