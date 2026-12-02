'use client';

import { ArrowLeft, Maximize2, Minimize2 } from 'lucide-react';
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { Chapter } from '../lib/journey';
import './journey-arrival.css';

const scenes = {
  advent: { place: 'The pilgrim road', description: 'A winding road crosses violet hills toward a lamplit abbey.', ratio: 624 / 416, focus: .69 },
  christmas: { place: 'Bethlehem', description: 'Mary and Joseph kneel beside the infant Jesus in a small stable on the mountainside.', ratio: 576 / 720, focus: .5 },
  winter: { place: 'The winter crossing', description: 'Snow rests on a stone bridge above a clear mountain stream.', ratio: 2, focus: .5 },
  lent: { place: 'The desert hermitage', description: 'A switchback climbs to a chapel cut into warm sandstone beneath a crescent moon.', ratio: 2, focus: .57 },
  triduum: { place: 'The cloister', description: 'Evening light fills the abbey cloister and its enclosed garden.', ratio: 737 / 410, focus: .56 },
  easter: { place: 'The garden tomb', description: 'The sun rises above an open tomb framed by lilies and flowering trees.', ratio: 2, focus: .51 },
  summer: { place: 'The millstream', description: 'A wooden waterwheel stands among golden fields and green mountain pastures.', ratio: 2, focus: .4 },
  michael: { place: 'The hilltop chapel', description: 'A small chapel and cypress trees stand against the evening sky.', ratio: 3, focus: .5 },
  autumn: { place: 'The gatehouse', description: 'A lantern lights the gatehouse where a pilgrim path turns through copper trees.', ratio: 2, focus: .76 },
} satisfies Record<Chapter['part'], { place: string; description: string; ratio: number; focus: number }>;

export default function JourneyArrival({ chapter, onBack }: { chapter: Chapter; onBack: () => void }) {
  const { place, description, ratio, focus } = scenes[chapter.part];
  const image = chapter.part === 'christmas' ? 'arrival-christmas' : 'journey-' + chapter.art;
  const viewport = useRef<HTMLDivElement>(null);
  const [fits, setFits] = useState(false);
  const [canPan, setCanPan] = useState(false);
  useLayoutEffect(() => {
    const frame = viewport.current;
    if (!frame) return;
    function frameScene() {
      if (!frame) return;
      const pictureWidth = frame.clientHeight * ratio;
      setCanPan(pictureWidth > frame.clientWidth + 2);
      frame.scrollLeft = fits ? 0 : pictureWidth * focus - frame.clientWidth / 2;
    }
    frameScene();
    const observer = new ResizeObserver(frameScene);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [fits, focus, ratio]);
  return <div className="journey-arrival" data-part={chapter.part}
    style={{ '--arrival-ratio': ratio } as CSSProperties}>
    <div className="journey-chapter-frame journey-arrival-atmosphere" data-art={chapter.art} aria-hidden="true" />
    <div className="journey-arrival-picture" ref={viewport} data-art={chapter.art} data-fit={fits}
      role="region" aria-label={place + ' landscape'} tabIndex={canPan && !fits ? 0 : undefined}>
      <div className="journey-chapter-frame journey-arrival-print" data-art={chapter.art} role="img" aria-label={description}>
        {/* The embedded preview remains visible while the larger bundled painting loads. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={'/images/' + image + '.webp'} alt="" onError={event => { event.currentTarget.style.visibility = 'hidden'; }} />
        <span className="journey-arrival-light" aria-hidden="true" />
      </div>
    </div>
    <span className="journey-arrival-touchdown" aria-hidden="true" />
    <button type="button" data-journey-back className="journey-arrival-back" onClick={onBack}>
      <ArrowLeft aria-hidden="true" size={17} /> Back to map
    </button>
    {canPan && <button type="button" className="journey-arrival-fit" aria-pressed={fits} aria-label="Fit entire scene"
      onClick={() => setFits(!fits)}>{fits ? <Maximize2 size={17} aria-hidden="true" /> : <Minimize2 size={17} aria-hidden="true" />}</button>}
    <p className="journey-arrival-caption">{place}</p>
  </div>;
}
