'use client';

import { useRef, useState, type ReactNode, type RefObject } from 'react';
import {
  ArrowLeft, ArrowRight, BookOpen, Check, ChevronLeft, ChevronRight, CircleDot, Dumbbell,
  Flame, Footprints, Leaf, Lightbulb, Mountain, Sparkles, Trees, X,
} from 'lucide-react';
import { cadenceHaptic } from '@/lib/cadence-haptics';
import { celebrations } from '../lib/celebrations';
import { dateLabel, dateObject, shiftTrainingDate, trainingWeek, type DaybookRecords } from '../lib/daybook';
import { trainingDay, trainingTotals } from '../lib/training';
import { savedCheckFeedback } from './check-feedback';
import { usePanel } from './use-panel';

const movementIcons = { rest: Leaf, game: CircleDot, strength: Dumbbell, outdoors: Trees, incline: Mountain };
const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' });
const shortDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

type TrainingDate = ReturnType<typeof trainingDay>;
const imageDescriptions: Record<TrainingDate['prayer']['art'], string> = {
  'at-the-door': 'Joseph knocks on a door in Bethlehem as Mary waits beside a donkey.',
  annunciation: 'The angel Gabriel offers a stem of lilies to Mary at dawn.',
  visitation: 'Mary and Elizabeth embrace with joy at the gate of a hillside village.',
  shepherd: 'Jesus holds a lamb close on a hillside above a lake.',
  loaves: 'Five loaves and two fish fill a basket beside the Sea of Galilee.',
  pentecost: 'The Holy Spirit descends on Mary and the disciples in the upper room.',
  'scene-lent': 'A winding path climbs to a hermitage in the desert.',
  'scene-christmas': 'A star shines over a small stable where Mary and Joseph kneel beside Jesus.',
  'advent-road': 'Lanterns light a snowy path toward a chapel at dawn.',
  lavender: 'A path through lavender leads to a hilltop chapel.',
  oratory: 'A candle glows beneath the stained glass of a quiet chapel.',
  galilee: 'Jesus extends his hand beside a fishing boat on the shore of Galilee.',
  gethsemane: 'Jesus bows his head in prayer under the olive trees of Gethsemane.',
  calvary: 'Three crosses stand against the evening sky beyond the cloister.',
  nativity: celebrations.christmas.scenes[0].alt,
  magi: celebrations.christmas.scenes[1].alt,
  gifts: celebrations.christmas.scenes[2].alt,
  'garden-dawn': celebrations.easter.scenes[0].alt,
  risen: celebrations.easter.scenes[1].alt,
  emmaus: celebrations.easter.scenes[2].alt,
};
type PrayerProps = {
  day: TrainingDate;
  editable: boolean;
  onPrayer: (checked: boolean) => boolean;
};

function PracticePage({ kind, art, alt, caption, title, invitation, words, close, children }: {
  kind: 'prayer' | 'movement'; art: string; alt: string; caption: string; title: string;
  invitation: string; words: string; close: () => void; children: ReactNode;
}) {
  const panel = usePanel();
  return <dialog className={'prayer-visit' + (kind === 'movement' ? ' movement-visit' : '')}
    ref={panel} aria-labelledby={kind + '-visit-title'}
    onCancel={event => { event.preventDefault(); close(); }}
    onClick={event => { if (event.target === panel.current) close(); }}>
    <section>
      <button className="prayer-close" type="button" onClick={close}
        aria-label={kind === 'movement' ? 'Close ideas' : 'Close prayer'}><X size={20} aria-hidden="true" /></button>
      <div className="prayer-image" data-art={art}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={'/images/' + art + '.webp'} alt={alt} />
        {art === 'oratory' && <span aria-hidden="true" />}
      </div>
      <div className="prayer-page">
        <p className="prayer-reference">{caption}</p>
        <h2 id={kind + '-visit-title'}>{title}</h2>
        <p className="prayer-invitation">{invitation}</p>
        <p className="prayer-words">{words}</p>
        {children}
      </div>
    </section>
  </dialog>;
}

// Mount these guides inside the keyed day. A visit still open at midnight
// must never save the following day's prayer when someone taps Amen.
function PrayNow({ day, editable, onPrayer }: PrayerProps) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const close = () => { setFailed(false); setOpen(false); };
  function finish() {
    if (!day.spiritual && editable) {
      if (!onPrayer(true)) {
        setFailed(true);
        return;
      }
      cadenceHaptic('success');
    }
    close();
  }
  return <>
    <button type="button" className="pray-now" aria-haspopup="dialog" onClick={() => {
      cadenceHaptic('selection');
      setOpen(true);
    }}><BookOpen size={17} aria-hidden="true" />{day.spiritual ? 'Pray again' : 'Pray now'}</button>
    {open && <PracticePage kind="prayer" art={day.prayer.art} alt={imageDescriptions[day.prayer.art]}
      caption={day.season + ' · ' + day.prayer.reference} title={day.prayer.title}
      invitation={day.prayer.invitation} words={day.prayer.words} close={close}>
      {failed && <p role="alert">Prayer not saved. Try again or close to return to Training.</p>}
      <button className="prayer-amen" type="button" onClick={finish}>
        {day.spiritual || !editable ? 'Amen' : failed ? 'Retry saving prayer' : 'Amen · Mark complete'}
        <Check size={18} aria-hidden="true" />
      </button>
    </PracticePage>}
  </>;
}

function MovementIdeas({ day }: { day: TrainingDate }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return <>
    <button type="button" className="movement-ideas" aria-haspopup="dialog" aria-label="Movement ideas"
      onClick={() => { cadenceHaptic('selection'); setOpen(true); }}>
      <Lightbulb size={16} aria-hidden="true" /> Ideas
    </button>
    {open && <PracticePage kind="movement" art={day.art} alt={day.ideas.alt} caption="Move at your pace"
      title={day.movement.title} invitation={day.ideas.option} words={day.ideas.intention} close={close}>
      <button className="prayer-amen" type="button" onClick={close}>
        <ArrowLeft size={17} aria-hidden="true" /> Back to Training
      </button>
    </PracticePage>}
  </>;
}

function PracticeArt({ name }: { name: string }) {
  return <div className="training-art" aria-hidden="true" data-art={name}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={'/images/' + name + '.webp'} alt="" />
    <span className="training-glints"><i /><i /><i /><i /><i /></span>
  </div>;
}

function PracticeMarks({ day }: { day: TrainingDate }) {
  return <span className="training-marks" aria-hidden="true">
    <span data-done={day.physical}>{day.physical ? <Check /> : <Footprints />}</span>
    <span data-done={day.spiritual}>{day.spiritual ? <Check /> : <Flame />}</span>
  </span>;
}

function practiceLabels(day: TrainingDate, preview = false) {
  const status = (done: boolean) => preview ? '' : done ? ', complete' : ', open';
  return 'Physical, ' + day.movement.title + status(day.physical) +
    '. Spiritual, ' + day.prayer.title + status(day.spiritual);
}

type TrainingInfo = { records: DaybookRecords; date: string };

export function TrainingLink({ records, date, trigger, open }: TrainingInfo & {
  trigger: RefObject<HTMLButtonElement | null>; open: () => void;
}) {
  const day = trainingDay(records, date);
  return <button ref={trigger} type="button" className="training-link" onClick={open}
    aria-label={'Open training. ' + practiceLabels(day)}>
    <PracticeMarks day={day} />
    <span><strong>{day.both ? 'Training complete' : 'Training'}</strong>
      <small>{day.movement.title} · {day.prayer.title}</small>
    </span>
    <ChevronRight size={17} aria-hidden="true" />
  </button>;
}

export function TrainingProgress({ records, date, open }: TrainingInfo & { open: () => void }) {
  const totals = trainingTotals(records, date);
  if (!totals.physical && !totals.spiritual) return null;
  return <section className="training-progress" aria-labelledby="training-progress-title">
    <h2 id="training-progress-title">Training <small>All time</small></h2>
    <dl>{([
      ['Physical', totals.physical, Footprints], ['Spiritual', totals.spiritual, Flame],
      ['Both', totals.both, Sparkles],
    ] as const).map(([label, count, Icon]) => <div key={label}>
      <dt><Icon size={15} aria-hidden="true" />{label}</dt>
      <dd>{count} <small>{count === 1 ? 'day' : 'days'}</small></dd>
    </div>)}</dl>
    <button type="button" className="db-history-link" onClick={open}>Open Training <ArrowRight size={16} aria-hidden="true" /></button>
  </section>;
}

type TrainingProps = TrainingInfo & {
  today: string; editable: boolean;
  onSelect: (date: string) => void;
  onMovement: (input: HTMLInputElement) => void;
  onPrayer: PrayerProps['onPrayer'];
  returnLabel?: string;
  onReturn: () => void;
  direction?: 'next' | 'previous';
};

export default function Training({
  records, date, today, editable, onSelect, onMovement, onPrayer, returnLabel, onReturn, direction,
}: TrainingProps) {
  const day = trainingDay(records, date, today);
  const heading = useRef<HTMLHeadingElement>(null);
  const Movement = movementIcons[day.movement.kind];
  const rest = day.movement.kind === 'rest';
  const activityLabel = rest ? (day.physical ? 'Rest complete' : 'I rested')
    : (day.physical ? 'Movement complete' : 'Mark complete');
  const future = date > today;
  const opens = 'Opens ' + shortDate.format(dateObject(date));
  const week = trainingWeek(date);
  const previousWeek = shiftTrainingDate(date, -7);
  const nextWeek = shiftTrainingDate(date, 7);
  const weekLabel = new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC', month: 'short', day: 'numeric',
    year: week.some(d => d.slice(0, 4) !== today.slice(0, 4)) ? 'numeric' : undefined,
  }).formatRange(dateObject(week[0]), dateObject(week.at(-1)!));
  const physical = week.filter(value => value <= today && records.days[value]?.checks.movement).length;
  const spiritual = week.filter(value => value <= today && records.prayers?.[value]).length;

  function select(value: string) {
    onSelect(value);
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
  }

  return <>
    <div className="training-pair" data-both={day.both} key={date} data-date-direction={direction}>
      <section className="training-card" data-track="physical" data-done={day.physical} aria-labelledby="movement-challenge">
        <PracticeArt name={day.art} />
        <div className="training-copy">
          <p className="training-kicker"><Movement aria-hidden="true" /> Physical</p>
          <h2 ref={heading} id="movement-challenge" tabIndex={-1}>{day.movement.title}</h2>
          <p>{day.movement.detail}</p>
        </div>
        <div className="training-actions">
          <label className="db-row db-challenge-check">
            <input type="checkbox" checked={day.physical} disabled={!editable}
              aria-label={'Complete movement challenge: ' + day.movement.title}
              onChange={event => onMovement(event.currentTarget)} />
            <span>{future ? opens : activityLabel}</span>
          </label>
          <MovementIdeas day={day} />
        </div>
      </section>
      <section className="training-card" data-track="spiritual" data-done={day.spiritual} aria-labelledby="prayer-challenge">
        <PracticeArt name={day.prayer.art} />
        <div className="training-copy">
          <p className="training-kicker"><Flame aria-hidden="true" /> Spiritual</p>
          <h2 id="prayer-challenge">{day.prayer.title}</h2>
          <p>{day.prayer.invitation}</p>
        </div>
        <div className="training-actions">
          {!future && <PrayNow day={day} editable={editable} onPrayer={onPrayer} />}
          <label className="db-row prayer-check">
            <input type="checkbox" checked={day.spiritual} disabled={!editable}
              aria-label={'Complete prayer: ' + day.prayer.title} onChange={event => {
                const input = event.currentTarget;
                if (onPrayer(input.checked)) savedCheckFeedback(input, input.checked);
              }} />
            <span>{future ? opens : day.spiritual ? 'Prayer complete' : 'I prayed'}</span>
          </label>
        </div>
      </section>
      <div role="status" className="training-blessing">
        {day.both && <p><Sparkles size={18} aria-hidden="true" /> Body and soul · Both complete</p>}
      </div>
    </div>
    {(date !== today || returnLabel) && <div className="training-links">
      {returnLabel && <button type="button" onClick={onReturn}><ArrowLeft size={15} aria-hidden="true" /> Back to {returnLabel}</button>}
      {date !== today && <button type="button" onClick={() => select(today)}>
        {returnLabel === 'Today' ? 'Today’s training' : 'Jump to today'}
      </button>}
    </div>}
    <section className="training-week" aria-labelledby="training-week-title">
      <div className="db-week-heading">
        <div><h2 id="training-week-title">{week.includes(today) ? 'This week' : 'Training week'}</h2>
          <p>{weekLabel}</p>
        </div>
        <div className="db-week-arrows">
          <button type="button" aria-label="Previous week" disabled={!previousWeek}
            onClick={() => previousWeek && onSelect(previousWeek)}><ChevronLeft aria-hidden="true" /></button>
          <button type="button" aria-label="Next week" disabled={!nextWeek}
            onClick={() => nextWeek && onSelect(nextWeek)}><ChevronRight aria-hidden="true" /></button>
        </div>
      </div>
      <p className="training-week-total" aria-live="polite">
        <span>Physical {physical}/{week.length}</span> <span>Spiritual {spiritual}/{week.length}</span>
      </p>
      <ul>{week.map(value => {
        const entry = trainingDay(records, value, today);
        return <li key={value}><button type="button" aria-current={value === date ? 'true' : undefined}
          onClick={() => select(value)}
          aria-label={dateLabel(value) + (value > today ? ', preview' : '') + '. ' + practiceLabels(entry, value > today)}>
          <time dateTime={value}>{weekday.format(dateObject(value))}<strong>{Number(value.slice(-2))}</strong></time>
          <span>{entry.movement.title}<small>{entry.prayer.title}</small></span>
          <PracticeMarks day={entry} />
          <ChevronRight size={14} aria-hidden="true" />
        </button></li>;
      })}</ul>
    </section>
  </>;
}
