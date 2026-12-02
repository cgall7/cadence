'use client';

import { BookOpen, CalendarDays, ChevronDown } from 'lucide-react';
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { Chapter } from '../lib/journey';
import { practiceRelease } from '../lib/season-plan';
import type { SeasonalData } from '../lib/season-routines';
import SeasonPlan from './season-plan';
import './journey-arrival.css';

const scenes = {
  advent: { place: 'The pilgrim road', description: 'A winding road leads to a lamplit chapel.', focus: .32, cardRatio: 1.5 },
  christmas: { place: 'Bethlehem', description: 'Mary and Joseph kneel beside the infant Jesus in a small stable.', focus: .5, cardRatio: .8 },
  winter: { place: 'The winter crossing', description: 'Snow rests on a stone bridge above a clear mountain stream.', focus: .49, cardRatio: 2 },
  lent: { place: 'The desert hermitage', description: 'A switchback climbs to a chapel cut into warm sandstone beneath a crescent moon.', focus: .58, cardRatio: 2 },
  triduum: { place: 'The cloister', description: 'Evening light fills the abbey cloister and its enclosed garden.', focus: .5, cardRatio: 737 / 410 },
  easter: { place: 'The garden tomb', description: 'The sun rises above an open tomb framed by lilies and flowering trees.', focus: .51, cardRatio: 2 },
  summer: { place: 'The millstream', description: 'A wooden waterwheel stands among golden fields and green mountain pastures.', focus: .46, cardRatio: 2 },
  michael: { place: 'The hilltop chapel', description: 'A small chapel and cypress trees stand against the evening sky.', focus: .53, cardRatio: 3 },
  autumn: { place: 'The gatehouse', description: 'A lantern lights the gatehouse where a pilgrim path turns through copper trees.', focus: .78, cardRatio: 2 },
} satisfies Record<Chapter['part'], { place: string; description: string; focus: number; cardRatio: number }>;

type ArrivalProps = {
  chapter: Chapter;
  dateRange: string;
  today: string;
  date: string;
  seasonal: SeasonalData;
  releaseLabel: string;
  released: boolean;
};

export default function JourneyArrival({ chapter, dateRange, today, date, seasonal, releaseLabel, released }: ArrivalProps) {
  const { place, description, focus, cardRatio } = scenes[chapter.part];
  const card = chapter.part === 'christmas' ? 'arrival-christmas' : 'journey-' + chapter.art;
  const viewport = useRef<HTMLDivElement>(null);
  const [ratio, setRatio] = useState<number | null>(null);
  const [cardWidth, setCardWidth] = useState(chapter.part === 'christmas' ? 152 : 136);
  const [canPan, setCanPan] = useState(false);

  useLayoutEffect(() => {
    const frame = viewport.current;
    if (!frame) return;
    const frameScene = () => {
      setCanPan(frame.scrollWidth > frame.clientWidth + 2);
      frame.scrollLeft = frame.scrollWidth * focus - frame.clientWidth / 2;
    };
    frameScene();
    const observer = new ResizeObserver(frameScene);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [focus, ratio]);

  return <section className="journey-arrival" data-part={chapter.part} aria-labelledby="journey-arrival-title"
    style={{ '--arrival-ratio': ratio ?? cardRatio, '--arrival-card-width': cardWidth + 'px' } as CSSProperties}>
    <div className="journey-arrival-picture" data-preview={ratio === null || undefined} ref={viewport} role="region" aria-label={place + ' landscape'}
      tabIndex={canPan ? 0 : undefined}>
      <div className="journey-chapter-frame journey-arrival-print" data-art={chapter.art} role="img" aria-label={description}>
        {/* The bundled card and its inline preview cover slow or unavailable scene paintings. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={'/images/' + card + '.webp'} alt=""
          onLoad={event => setCardWidth(event.currentTarget.naturalWidth / Math.max(1, window.devicePixelRatio))}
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
        {released ? <details className="journey-arrival-practices">
          <summary><BookOpen size={17} strokeWidth={1.5} aria-hidden="true" /> Season practices
            <ChevronDown className="journey-practices-chevron" size={17} aria-hidden="true" />
          </summary>
          <SeasonPlan chapter={chapter} today={today} date={date} data={seasonal} />
        </details> : <p className="journey-arrival-release"><CalendarDays size={17} strokeWidth={1.5} aria-hidden="true" />
          <span>Practices open <time dateTime={practiceRelease(chapter.days[0])}>{releaseLabel}</time></span>
        </p>}
      </div>
    </div>
  </section>;
}
