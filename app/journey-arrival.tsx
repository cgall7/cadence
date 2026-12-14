'use client';

import { CalendarDays, ChevronLeft, Sparkles, ArrowRight } from 'lucide-react';
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { feastFor, type Story } from '../lib/celebrations';
import { chapterScene, type Chapter } from '../lib/journey';
import { practiceRelease } from '../lib/season-plan';
import type { SeasonalData } from '../lib/season-routines';
import SeasonPlan from './season-plan';
import './journey-arrival.css';

const scenes = {
  advent: { place: 'The pilgrim road', description: 'Sunbeams reach a snow-covered chapel with a single glowing window.', focus: .36 },
  christmas: { place: 'Bethlehem', description: 'Two lanterns light the manger in a timber stable beneath the mountains.', focus: .655 },
  winter: { place: 'The winter crossing', description: 'Snow rests on a stone bridge above a thawing mountain stream.', focus: .49 },
  lent: { place: 'The wilderness', description: 'The road bends through the ochre cliffs of the desert.', focus: .65 },
  triduum: { place: 'Calvary', description: 'Three wooden crosses rise above a ridge in the morning mist.', focus: .5 },
  easter: { place: 'The garden tomb', description: 'A flowering tree shades the open tomb. Sunlight catches the stone rolled aside.', focus: .39 },
  summer: { place: 'The millstream', description: 'Water spills from a mill wheel beside a green meadow.', focus: .66 },
  michael: { place: 'The abbey', description: 'Lavender blooms below the bell tower of a hillside abbey.', focus: .47 },
  autumn: { place: 'The cathedral', description: 'The lake reflects the light on a cathedral among copper trees.', focus: .68 },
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
  const card = 'journey-' + chapter.art;
  const viewport = useRef<HTMLDivElement>(null);
  const [ratio, setRatio] = useState<number | null>(null);
  const [cardWidth, setCardWidth] = useState(162);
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
    style={{ '--arrival-ratio': ratio ?? 1.5, '--arrival-card-width': cardWidth + 'px' } as CSSProperties}>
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
        <img src={chapterScene(chapter.part)} alt="" data-loaded={ratio !== null}
          onLoad={event => { const img = event.currentTarget; setRatio(img.naturalWidth / img.naturalHeight); }} />
      </div>
    </div>
    <div className="journey-arrival-caption">
      <div className="journey-arrival-copy">
        <p className="journey-arrival-place">{place}</p>
        <h2 id="journey-arrival-title">{chapter.title}</h2>
        <p className="journey-arrival-dates">{dateRange}</p>
        <div className="journey-invitation">
          <p className="journey-arrival-note">{chapter.note}</p>
          {feast && <button type="button" className="journey-celebrate"
            onClick={() => onStory({ feast, mode: live ? 'live' : 'demo' })}>
            <Sparkles size={18} aria-hidden="true" />
            {live ? 'Celebrate ' : 'Preview '}{chapter.title} <ArrowRight size={17} aria-hidden="true" />
          </button>}
        </div>
        {released ? <SeasonPlan chapter={chapter} today={today} date={date} data={seasonal} />
        : <p className="journey-arrival-release"><CalendarDays size={17} strokeWidth={1.5} aria-hidden="true" />
          <span>Practices open <time dateTime={practiceRelease(chapter.days[0])}>{releaseLabel}</time></span>
        </p>}
      </div>
    </div>
  </section>;
}
