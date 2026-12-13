'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { cadenceHaptic } from '@/lib/cadence-haptics';
import { savedCheckFeedback } from './check-feedback';
import { ArrowRight, Sparkles, ChartNoAxesColumn, Check, ChevronDown, ChevronLeft, ChevronRight, CircleDot, Dumbbell, Footprints, Leaf, Mountain, Route, Sunrise, Trees } from 'lucide-react';
import { foodReminder } from '../lib/advent-content';
import { registerPwa } from '../lib/pwa';
import { journeyChapters, journeyYear } from '../lib/journey';
import { followingPlan, practiceRelease } from '../lib/season-plan';
import { feastAction } from '../lib/feast-actions';
import { addGift, celebrations, feastDay, feastFor, type Story } from '../lib/celebrations';
import Celebration, { FeastDemos } from './celebration';
import SeasonPlan from './season-plan';
import AdventRoutine from './advent-routine';
import { changeRoutines, affectsSeasonalRoutines, emptySeasonal, readSeasonalRoutines, seasonalChanged } from '../lib/season-routines';
import { nextEasternMidnight } from '../lib/civil-date';
import SeasonalRoutines from './season-routines';
import { liturgicalSeasonForDate, michaelDay, seasonNames } from '../lib/liturgical-season';
import {
  adventAction, adventItems, categories, familyRoutine, dayProgress, dateLabel, dateObject, dates, easternDate, emptyDay,
  first, last, plan, shiftTrainingDate, totals, trainingWeek,
  type Day, type DaybookRecords,
} from '../lib/daybook';
import { affectsDaybook, changeDay, readDaybook } from '../lib/daybook-storage';
import { DevotionRibbon } from './season-art';
import JourneyMap from './journey-map';
import DeviceStatus from './device-status';
import LifetimeJourney from './lifetime-journey';
import './daybook.css';
import './daybook-motion.css';
import './daybook-season.css';

const views = ['Today', 'Calendar', 'Training', 'Progress'] as const;
const viewIcons = { Today: Sunrise, Calendar: Route, Training: Footprints, Progress: ChartNoAxesColumn };
type View = typeof views[number];
type TrainingOrigin = { view: 'Today' | 'Calendar'; date: string; scroll: number };
const movementIcons = { rest: Leaf, game: CircleDot, strength: Dumbbell, outdoors: Trees, incline: Mountain };
const shortDay = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' });
const shortDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

export default function Daybook() {
  const [demos, setDemos] = useState(false);
  const [story, setStory] = useState<Story | null>(null);
  const [view, setView] = useState<View>('Today');
  const [localDate, setToday] = useState<string>();
  const today = localDate ?? first;
  const [selected, setSelected] = useState<string | null>(null);
  const [records, setRecords] = useState<DaybookRecords>({ days: {}, familyDays: [] });
  const [seasonal, setSeasonal] = useState(emptySeasonal);
  const [seasonalError, setSeasonalError] = useState(false);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState('');
  const [drafts, setDrafts] = useState<Record<string, { value: string; failed: boolean }>>({});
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
    function openPreview() {
      const hash = window.location.hash;
      if (hash === '#demo/christmas' || hash === '#demo/easter') {
        setDemos(false);
        setStory({ mode: 'demo', feast: hash === '#demo/christmas' ? 'christmas' : 'easter' });
      } else if (hash === '#journey') {
        setDemos(false);
        setStory(null);
        setView('Calendar');
      } else return;
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
    }
    openPreview();
    window.addEventListener('hashchange', openPreview);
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
        setStatus(current => current === 'Saved entries could not be opened.' ? '' : current);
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
      window.removeEventListener('hashchange', openPreview);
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
  const hasChecklist = date <= today || (today >= practiceRelease(chapter.days[0]) && tally.total > 0);
  const index = dates.indexOf(date);
  const withinAdvent = index >= 0;
  const family = familyRoutine(records, date);
  const adventPrompt = adventAction(records, date);
  const draft = drafts[date];
  const summary = view === 'Today' && !withinAdvent;
  const themeDate = summary || view === 'Progress' ? today : date;
  const liturgy = liturgicalSeasonForDate(themeDate);
  const season = liturgy === 'triduum' ? 'lent' : liturgy;
  const devotion = michaelDay(themeDate);
  const heading = view !== 'Today' ? view : liturgy === 'advent' && chapter.days.indexOf(date) === 0 ?
    'First Sunday of Advent' : liturgy === 'advent' && chapter.days.indexOf(date) === 14 ? 'Gaudete Sunday' :
    seasonNames[liturgy];
  const day = records.days[date] ?? emptyDay;
  const schedule = plan(date);
  const editable = ready && date <= today;
  const showAdventProgress = view === 'Progress' && today >= first && dates.some(value => {
    const entry = records.days[value];
    return entry && (Object.keys(entry.checks).length || entry.note.trim() || Object.keys(entry.lifts).length);
  });
  const feast = feastFor(chapter);
  const invitation = feastAction(date);
  const active = followingPlan(seasonal, chapter);
  const seasonPlan = <SeasonPlan key={chapter.days[0]} chapter={chapter} today={today} date={date} data={seasonal} />;
  const next = useMemo(() => chapters[chapters.indexOf(chapter) + 1] ??
    (year < 10000 ? journeyChapters(year + 1)[0] : undefined), [chapter, chapters, year]);

  async function addToToday(index: number) {
    if (story?.mode !== 'live' || story.feast !== feast) throw new Error('Choose the current feast.');
    await changeRoutines(data => {
      if (today !== easternDate()) throw new Error('The day changed.');
      return addGift(data, chapter, today, index);
    });
    setStory(null);
    if (view !== 'Today') navigate('Today');
    requestAnimationFrame(() => {
      document.querySelector<HTMLElement>('.db-season-checks')?.scrollIntoView({ block: 'nearest' });
    });
    setStatus('Added to today’s practices.');
  }

  function navigate(next: View, day?: string) {
    if (ready) setStatus('');
    if (next !== view) {
      pendingNavigation.current = { top: 0 };
      setTabDirection(views.indexOf(next) > views.indexOf(view) ? 'forward' : 'back');
    }
    setOrigin(null);
    setDirection(undefined);
    setSelected(day ?? null);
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
      setRecords(current => ({ ...current, days: { ...current.days, [date]: saved } }));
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
    const pending = { value, failed: false };
    setDrafts(current => ({ ...current, [date]: pending }));
    const saved = await update(current => ({ ...current, note: value }));
    setDrafts(current => {
      if (current[date] !== pending) return current;
      if (!saved) return { ...current, [date]: { value, failed: true } };
      const rest = { ...current };
      delete rest[date];
      return rest;
    });
  }

  const reflection = date <= today && <details key={'reflection-' + date} className="db-plan-tools db-reflection"
    onToggle={event => {
      const panel = event.currentTarget;
      if (panel.open) panel.scrollIntoView({ block: 'nearest' });
    }}>
    <summary>Private reflection{draft?.failed ? ' · Unsaved' : draft ? '' : day.note.trim() ? ' · Saved' : ''}</summary>
    <label>{feast === 'christmas' ? 'Where did you make room for Jesus today?' :
      feast === 'easter' ? 'Where did you recognize the risen Christ?' : 'Where did you notice God today?'}
      <textarea aria-label="Private reflection (optional)" disabled={!editable} maxLength={10000} rows={3}
        onFocus={event => event.currentTarget.scrollIntoView({ block: 'nearest' })}
        value={draft?.value ?? day.note} onChange={event => void changeNote(event.target.value)} />
    </label>
    {draft?.failed ? <p role="alert">Reflection unsaved. Keep this window open.
      <button type="button" onClick={() => changeNote(draft.value)}>Retry saving</button></p>
      : <small>{draft ? 'Saving…' : 'Only on this device'}</small>}
  </details>;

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
      {view !== 'Today' && <section className="db-card db-feature">
        <h2>Advent action</h2>
        {row('action', adventPrompt)}
      </section>}
      {family && <div className="db-groups">
      {categories.map(category => {
        const entries = adventItems(records, date).filter(item => item.category === category && item.id !== 'action');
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
                  {item.id === 'hallow' && <p>Without Hallow, read Luke 1:26–38 and spend a minute with Mary’s yes.</p>}
                </details>
                {item.id === 'hallow' && <a href="https://hallow.com/blog/pray25/" target="_blank" rel="noreferrer">Open Hallow</a>}

                {item.id === 'movement' && <button ref={movementLink} onClick={openTraining}>
                  View movement challenge
                </button>}
              </div>
            ))}
            {category === 'Physical' && <p>{foodReminder}</p>}
            </div>
          </section>
        );
      })}
      </div>}
      {family && date === first && <p className="db-availability">Hallow starts tomorrow</p>}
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
        {date !== today && <button type="button" className="db-training-return" onClick={() => selectChallenge(today)}>Jump to today</button>}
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
        <p className="db-week-total" aria-live="polite">{week.filter(value => records.days[value]?.checks.movement).length} of {week.length} days complete</p>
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
  const familyElapsed = elapsed.filter(value => familyRoutine(records, value));
  const hallowDays = familyElapsed.filter(value => value !== first);
  const progress = showAdventProgress ? totals(records, today) : null;
  const progressView = progress && (
    <section className="db-card db-progress">
      <h2>{today > last ? 'Advent season summary' : 'Advent progress'}</h2>
      <p className="db-progress-total"><strong>{progress.done}</strong>{familyElapsed.length
        ? ' of ' + progress.planned + ' check-ins'
        : progress.done === 1 ? ' Advent action completed' : ' Advent actions completed'}</p>
      {familyElapsed.length > 0 && <ul className="db-progress-breakdown">{categories.map(category => {
        const count = totals(records, today, category);
        return <li key={category}>
          <span>{category}</span><small>{count.done} of {count.planned}</small>
          <progress max={count.planned || 1} value={count.done} aria-label={category} />
        </li>;
      })}</ul>}
      {familyElapsed.length > 0 && <div className="db-progress-stats">
      {hallowDays.length > 0 && <p>Hallow Pray25 · {hallowDays.filter(value => records.days[value]?.checks.hallow).length} of {hallowDays.length} sessions so far</p>}
      <p>Movement · {familyElapsed.filter(value => records.days[value]?.checks.movement).length} of {familyElapsed.length} planned days, including rest</p>
      <p>Partial days · {familyElapsed.filter(value => {
        const count = Object.keys(records.days[value]?.checks ?? {}).length;
        return count > 0 && count < adventItems(records, value).length;
      }).length}</p>
      </div>}
      {liftHistory.length > 0 && <details><summary>Saved lift history</summary>
        <ul>{liftHistory.map(({ date: value, exercise, sets }) => <li key={value + exercise}>
          <strong>{exercise}</strong> · {dateLabel(value)}
          <p>{sets.map(set => [set.weight && set.weight + ' lb', set.reps && set.reps + ' reps'].filter(Boolean).join(' × ')).join(', ')}</p>
        </li>)}</ul>
      </details>}
      {today > last && <button onClick={() => openRecordedDay(last)}>Review Advent history</button>}
    </section>
  );

  const devotionRibbon = michael && devotion !== null && <DevotionRibbon day={devotion}>
    <p>A Franciscan devotion in preparation for the feast of St. Michael.</p>
  </DevotionRibbon>;

  // Never briefly show the 2026 Advent checklist while the local clock and
  // the two device stores are still opening, especially on an offline launch.
  if (!localDate) return <main className="db-launch"><span role="status">Opening Cadence…</span></main>;

  return (
    <main className="db-shell" data-season={season} data-part={chapter.part} data-view={view.toLowerCase()}>
      {view !== 'Calendar' && <header className="db-header">
        <div className="db-header-copy">
          <p>Cadence</p>
          <h1 ref={pageTitle} tabIndex={-1}>{heading}</h1>
          <p key={themeDate} className="db-header-date" data-date-direction={direction}>
            <time dateTime={themeDate}>{dateLabel(themeDate)}</time>
            {view === 'Today' && <span> · Day {chapter.days.indexOf(date) + 1} of {chapter.days.length}</span>}
          </p>
        </div>
        {view === 'Today' && <button className="db-demo-shortcut" type="button" aria-haspopup="dialog" onClick={() => setDemos(true)}><Sparkles size={15} aria-hidden="true" /> Demos</button>}
      </header>}
      {view === 'Today' && <>
        {feast && <section className="db-today-practice live-celebration">
          <p className="db-practice-caption">{feastDay(chapter, date) ?? ('Day ' + (chapter.days.indexOf(date) + 1) + ' of ' + chapter.title)}</p>
          <h2>{feast === 'christmas' ? 'Joy to the world!' : 'Alleluia! Christ is risen.'}</h2>
          <button type="button" onClick={() => setStory({ feast, mode: 'live' })}>
            {celebrations[feast].invitation} <ArrowRight size={18} aria-hidden="true" />
          </button>
        </section>}
        {withinAdvent && <section className="db-today-practice db-hero-action" aria-labelledby="today-action">
          <p className="db-practice-caption">Today’s Advent action</p>
          <h2 id="today-action">{adventPrompt}</h2>
          <label className="db-row db-challenge-check">
            <input type="checkbox" disabled={!editable} checked={Boolean(day.checks.action)}
              aria-label={'Complete practice: ' + adventPrompt} onChange={event => check('action', event.currentTarget)} />
            <span>{date > today ? 'Opens ' + shortDate.format(dateObject(date)) : day.checks.action ? 'Practice complete' : 'Mark complete'}</span>
          </label>
        </section>}
        {devotionRibbon}
        {summary && !active && !seasonalError && ready && !feast && seasonPlan}
        {tally.total > (withinAdvent ? 1 : 0) && <div className="db-practices-heading"><h2>{tally.done === tally.total ? 'All done today' : 'Daily practices'}</h2>
          <small aria-live="polite">{tally.done} of {tally.total} complete</small>
        </div>}
        {invitation && <div className="db-feast-action">{row('feast', invitation)}</div>}
        <SeasonalRoutines data={seasonal} date={today} today={today} />
        {checklist}
        {reflection}
        {ready && !seasonalError && (active || withinAdvent || feast) && <details className="db-plan-tools" key={chapter.days[0]}>
          <summary>{active ? 'Your ' + chapter.title + ' plan' : 'Set up ' + chapter.title + ' practices'}</summary>
          {seasonPlan}
        </details>}
        {ready && withinAdvent && <AdventRoutine today={today} records={records}
          onChange={familyDays => setRecords(current => ({ ...current, familyDays }))} />}
        {ready && !seasonalError && next && today >= practiceRelease(next.days[0]) &&
          <details className="db-plan-tools" key={next.days[0]}>
            <summary>{followingPlan(seasonal, next) ? next.title + ' ready' : 'Prepare for ' + next.title} · {shortDate.format(dateObject(next.days[0]))}</summary>
            <SeasonPlan chapter={next} today={today} date={next.days[0]} data={seasonal} />
          </details>}
        {demos && <FeastDemos chapters={chapters} onOpen={selection => { setDemos(false); setStory(selection); }} onClose={() => setDemos(false)} />}
      </>}
      {view === 'Calendar' && <div className="db-journey">
        <JourneyMap onStory={setStory} titleRef={pageTitle} date={date} today={today} records={records} seasonal={seasonal} direction={direction} onSelect={chooseDate} onOpen={() => {
          cadenceHaptic('selection');
          focusJourneyDay();
        }} />
        {devotionRibbon}
        {hasChecklist && <section aria-labelledby="journey-day-heading">
          <h2 id="journey-day-heading" ref={journeyDay} tabIndex={-1}>{dateLabel(date)}</h2>
          {invitation && <div className="db-feast-action">{row('feast', invitation, date > today ? 'Opens ' + dateLabel(date) : undefined)}</div>}
          <SeasonalRoutines data={seasonal} date={date} today={today} />
          {withinAdvent && <div className="db-calendar-day" data-date-direction={direction} key={date}>{checklist}</div>}
          {!family && day.checks.movement && <section className="db-card">
            <h3>Movement recorded</h3>
            <p>{schedule.title}</p>
            <button ref={movementLink} type="button" onClick={openTraining}>View movement challenge</button>
          </section>}
          {reflection}
        </section>}
      </div>}
      {(view === 'Training' || view === 'Progress') && devotionRibbon}
      {view === 'Training' && trainingView}
      {view === 'Progress' && <>
        <LifetimeJourney records={records} seasonal={seasonal} today={today} onOpenDay={openRecordedDay} onOpenToday={() => navigate('Today')} />
        {showAdventProgress && <details className="db-card db-progress-tools">
          <summary>Advent 2026{liftHistory.length > 0 && ' and lift history'}</summary>
          {progressView}
        </details>}
        <details className="db-card db-progress-tools">
          <summary>Personal practices</summary>
          <SeasonalRoutines data={seasonal} date={today} today={today} manage />
        </details>
        <DeviceStatus />
      </>}
      {seasonalError && <p role="alert" className="db-message">Your saved seasonal practices could not be opened.</p>}
      <p role="status" className="db-message" data-failed={status.includes('could not') || undefined}>{status}</p>
      {story && <Celebration key={story.feast + story.mode} story={story} onClose={() => setStory(null)} onAdd={addToToday} />}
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
