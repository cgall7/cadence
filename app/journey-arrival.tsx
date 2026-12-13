'use client';

import { CalendarDays, ChevronLeft, Sparkles, ArrowRight } from 'lucide-react';
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { feastFor, type Story } from '../lib/celebrations';
import type { Chapter } from '../lib/journey';
import { practiceRelease } from '../lib/season-plan';
import type { SeasonalData } from '../lib/season-routines';
import SeasonPlan from './season-plan';
import './journey-arrival.css';

const scenes = {
  advent: { place: 'The pilgrim road', description: 'A winding road leads to a lamplit chapel.', focus: .32 },
  christmas: { place: 'Bethlehem', description: 'Mary and Joseph kneel beside the infant Jesus in a small stable.', focus: .5 },
  winter: { place: 'The winter crossing', description: 'Snow rests on a stone bridge above a clear mountain stream.', focus: .49 },
  lent: { place: 'The desert hermitage', description: 'A switchback climbs to a chapel cut into warm sandstone beneath a crescent moon.', focus: .58 },
  triduum: { place: 'The cloister', description: 'Evening light fills the abbey cloister and its enclosed garden.', focus: .5 },
  easter: { place: 'The garden tomb', description: 'The sun rises above an open tomb framed by lilies and flowering trees.', focus: .51 },
  summer: { place: 'The millstream', description: 'A wooden waterwheel stands among golden fields and green mountain pastures.', focus: .46 },
  michael: { place: 'The hilltop chapel', description: 'A stone path winds through lavender to a lantern-lit chapel between two cypresses.', focus: .55 },
  autumn: { place: 'The gatehouse', description: 'A lantern hangs beneath a stone arch. A leaf-strewn path leads through it under copper and crimson trees.', focus: .52 },
} satisfies Record<Chapter['part'], { place: string; description: string; focus: number }>;

type ArrivalProps = {
  chapter: Chapter;
  fromList: boolean;
  onBack: () => void;
  onStory: (story: Story) => void;
  dateRange: string;
  today: string;
  date: string;
  seasonal: SeasonalData;
  releaseLabel: string;
  released: boolean;
};

export default function JourneyArrival({ fromList, chapter, onBack, onStory, dateRange, today, date, seasonal, releaseLabel, released }: ArrivalProps) {
  const { place, description, focus } = scenes[chapter.part];
  const feast = feastFor(chapter);
  const live = chapter.days.includes(today);
  const isNativity = chapter.part === 'christmas';
  const card = isNativity ? 'arrival-christmas' : 'journey-' + chapter.art;
  const viewport = useRef<HTMLDivElement>(null);
  const [ratio, setRatio] = useState<number | null>(null);
  const [cardWidth, setCardWidth] = useState(isNativity ? 152 : 162);
  const [canPan, setCanPan] = useState(false);

  useLayoutEffect(() => {
    const frame = viewport.current;
    if (!frame) return;
    const frameScene = () => {
      frame.style.setProperty('--preview-density', String(window.devicePixelRatio || 1));
      setCanPan(frame.scrollWidth > frame.clientWidth + 2);
      frame.scrollLeft = frame.scrollWidth * focus - frame.clientWidth / 2;
    };
    frameScene();
    const observer = new ResizeObserver(frameScene);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [focus, ratio]);

  return <section className="journey-arrival" data-part={chapter.part} aria-labelledby="journey-arrival-title"
    style={{ '--arrival-ratio': ratio ?? (isNativity ? .8 : 9 / 4), '--arrival-card-width': cardWidth + 'px' } as CSSProperties}>
    <button type="button" className="journey-glass-back" data-journey-back aria-label={fromList ? 'Back to season list' : 'Back to map'} onClick={onBack}>
      <ChevronLeft size={18} strokeWidth={2.2} aria-hidden="true" /> {fromList ? 'List' : 'Map'}
    </button>
    <div className="journey-arrival-picture" data-preview={ratio === null || undefined} ref={viewport} role="region" aria-label={place + ' landscape'}
      tabIndex={canPan ? 0 : undefined}>
      <div className="journey-chapter-frame journey-arrival-print" data-art={chapter.art} role="img" aria-label={description}>
        {/* The bundled card and its inline preview cover slow or unavailable scene paintings. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={'/images/' + card + '.webp'} alt=""
          onLoad={event => setCardWidth(event.currentTarget.naturalWidth)}
          onError={event => { event.currentTarget.hidden = true; }} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={'/images/scene-' + chapter.part + '.webp'} alt="" data-loaded={ratio !== null}
          onLoad={event => { const img = event.currentTarget; setRatio(img.naturalWidth / img.naturalHeight); }} />
      </div>
    </div>
    <div className="journey-arrival-caption">
      <div className="journey-arrival-copy">
        <p className="journey-arrival-place">{place}</p>
        <h2 id="journey-arrival-title">{chapter.title}</h2>
        <p className="journey-arrival-dates">{dateRange}</p>
        <p className="journey-arrival-note">{chapter.note}</p>
        {feast && <button type="button" className="journey-celebrate"
          onClick={() => onStory({ feast, mode: live ? 'live' : 'demo' })}>
          <Sparkles size={18} aria-hidden="true" />
          {live ? 'Celebrate ' : 'Preview '}{chapter.title} <ArrowRight size={17} aria-hidden="true" />
        </button>}
        {released ? <SeasonPlan chapter={chapter} today={today} date={date} data={seasonal} />
        : <p className="journey-arrival-release"><CalendarDays size={17} strokeWidth={1.5} aria-hidden="true" />
          <span>Practices open <time dateTime={practiceRelease(chapter.days[0])}>{releaseLabel}</time></span>
        </p>}
      </div>
    </div>
  </section>;
}
