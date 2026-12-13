'use client';

import { useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { ArrowRight, ChevronLeft, Gem, Flame, HeartHandshake, Utensils, MessageCircle, Music, Play, RotateCcw, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import { cadenceHaptic } from '../lib/cadence-haptics';
import { celebrations, type Story } from '../lib/celebrations';
import type { Chapter } from '../lib/journey';
import { chime } from './feast-chimes';
import './celebration.css';

function usePanel() {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const panel = dialog.current!;
    const trigger = document.activeElement;
    panel.showModal();
    return () => {
      panel.close();
      if (trigger instanceof HTMLElement) trigger.focus({ preventScroll: true });
    };
  }, []);
  return dialog;
}

const calendar = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

export function FeastDemos({ chapters, onOpen, onClose }: { chapters: Chapter[]; onOpen: (story: Story) => void; onClose: () => void }) {
  const panel = usePanel();
  return <dialog className="feast-demos" ref={panel} aria-labelledby="demo-title"
    onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={e => { if (e.target === panel.current) onClose(); }}>
    <section>
    <header><Sparkles size={21} aria-hidden="true" /> Demo mode
      <button type="button" aria-label="Close demos" onClick={onClose}><X size={19} /></button>
    </header>
    <h2 id="demo-title">Choose a celebration</h2>
    <p>Explore either story without changing your daybook.</p>
    <div>{(['christmas', 'easter'] as const).map(feast => {
      const chapter = chapters.find(item => item.part === feast);
      return <button key={feast} type="button" data-feast={feast} aria-label={'Preview ' + celebrations[feast].name}
        onClick={() => onOpen({ feast, mode: 'demo' })}>
        {/* eslint-disable-next-line @next/next/no-img-element -- Included in the offline release. */}
        <img src={'/images/' + (feast === 'christmas' ? 'magi' : 'risen') + '.webp'} alt="" />
        <span><Play size={15} fill="currentColor" aria-hidden="true" /> {celebrations[feast].name}
          {chapter && <small>{calendar.formatRange(new Date(chapter.days[0]), new Date(chapter.days.at(-1)!))}</small>}
        </span>
      </button>;
    })}</div>
    </section>
  </dialog>;
}

export default function Celebration({ story, onClose, onAdd }: {
  story: Story; onClose: () => void; onAdd: (choice: number) => Promise<void>;
}) {
  const dialog = usePanel();
  const audio = useRef<AudioContext | null>(null);
  const [sound, setSound] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const [step, setStep] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const demo = story.mode === 'demo';
  const feast = celebrations[story.feast];
  const scene = feast.scenes[step];
  const gift = choice === null ? null : feast.gifts[choice];
  const icons = story.feast === 'christmas' ? [Gem, Flame, HeartHandshake] : [Utensils, MessageCircle, Music];
  const [spark, setSpark] = useState({ x: 0, y: 0, number: 0 });
  const isChristmas = story.feast === 'christmas';

  useLayoutEffect(() => () => {
    void audio.current?.close().catch(() => {});
    audio.current = null;
  }, []);

  function ring(note: number, chord = false) {
    const context = audio.current;
    if (!context) return;
    try { chime(context, note, chord); }
    catch { setUnavailable(true); }
  }

  function toggleSound() {
    if (audio.current) {
      void audio.current.close().catch(() => {});
      audio.current = null;
      setSound(false);
      return;
    }
    try {
      const context = new AudioContext();
      audio.current = context;
      void context.resume().catch(() => { if (audio.current === context) setUnavailable(true); });
      setSound(true);
      ring(2);
    } catch { setUnavailable(true); }
  }

  function light(event: MouseEvent<HTMLButtonElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = event.detail ? (event.clientX - bounds.left) / bounds.width : .5;
    const y = event.detail ? (event.clientY - bounds.top) / bounds.height : .5;
    setSpark(previous => ({ x, y, number: previous.number + 1 }));
    ring(Math.round(7 * x));
    cadenceHaptic('selection');
  }

  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
    dialog.current?.scrollTo(0, 0);
  }, [step, choice, dialog]);

  function move(to: number, selected: number | null = null) {
    cadenceHaptic(selected === null ? 'selection' : 'success');
    ring(to * 2, selected !== null);
    setSpark({ x: 0, y: 0, number: 0 });
    setStep(to);
    setChoice(selected);
    setError(false);
  }
  async function keep() {
    if (demo || choice === null || saving) return;
    setSaving(true);
    try { await onAdd(choice); }
    catch { setSaving(false); setError(true); }
  }

  return <dialog className="feast-story" ref={dialog} data-feast={story.feast} aria-labelledby="story-title"
    onCancel={e => { e.preventDefault(); if (!saving) onClose(); }}>
    <div className="story-tools">
      {step > 0 && <button type="button" disabled={saving} aria-label="Previous scene"
        onClick={() => move(gift ? step : step - 1)}><ChevronLeft /></button>}
      <span>{feast.name}{demo && ' demo'}</span>
      <button type="button" disabled={unavailable} aria-pressed={sound && !unavailable}
        aria-label="Bell sounds" onClick={toggleSound}>{sound && !unavailable ? <Volume2 /> : <VolumeX />}</button>
      <button type="button" disabled={saving} aria-label="Close celebration" onClick={onClose}><X /></button>
    </div>
    {unavailable && <p role="status">Bells aren’t available on this device.</p>}
    <button type="button" className="story-art" key={scene.art} data-scene={scene.art} onClick={light}
      aria-label={scene.alt + (isChristmas ? ' Tap to scatter stars.' : ' Tap to scatter petals.')}>
      {/* eslint-disable-next-line @next/next/no-img-element -- Offline illustrations ship with the app. */}
      <img src={'/images/' + scene.art + '.webp'} alt={scene.alt} />
      {scene.art === 'magi' && <span className="story-comet" aria-hidden="true" />}
      <span className="story-light" aria-hidden="true" />
      <span className="story-particles" key={choice} aria-hidden="true">
        {Array.from({ length: gift ? 34 : 16 }, (_, i) =>
          <i key={i} style={{ '--x': (i * 37 + 3) % 97 + '%', '--y': (i * 53 + 9) % 85 + '%',
            '--delay': (i % 8) * .1 + 's', '--size': (4 + i % 5) + 'px' } as CSSProperties} />)}
      </span>
      {spark.number > 0 && <span className="story-burst" key={spark.number} aria-hidden="true"
        style={{ left: spark.x * 100 + '%', top: spark.y * 100 + '%' }}>
        {Array.from({ length: 18 }, (_, i) => {
          const angle = i * 2.4;
          const radius = 24 + (i * 37) % 65;
          return <i key={i} style={{ '--dx': Math.cos(angle) * radius + 'px', '--dy': Math.sin(angle) * radius - 20 + 'px' } as CSSProperties} />;
        })}
      </span>}
      {!step && !spark.number && <span className="story-hint">{isChristmas ? 'Tap to scatter stars' : 'Tap to scatter petals'}</span>}
    </button>
    <div className="story-copy">
      <div className="story-meta">{gift ? 'A prayer for today' : scene.reference}
        <span role="img" aria-label={'Scene ' + (step + 1) + ' of 3'}>{feast.scenes.map((item, i) =>
          <i key={item.art} data-lit={i <= step} />)}</span>
      </div>
      <h2 ref={heading} id="story-title" tabIndex={-1}>{gift ? feast.prayer : scene.title}</h2>
      <p>{gift ? gift.title : scene.body}</p>
      {gift ? <>
        {error && <p role="alert">Couldn’t add this practice. Please try again.</p>}
        <button className="story-go" type="button" disabled={saving} onClick={demo ? onClose : keep}>
          {demo ? 'Finish demo' : 'Add to Today'} <ArrowRight size={18} aria-hidden="true" />
        </button>
        <button className="story-replay" type="button" disabled={saving} onClick={() => move(0)}><RotateCcw size={15} /> Replay</button>
      </> : scene.next ?
        <button className="story-go" type="button" onClick={() => move(step + 1)}>
          {scene.next} <ArrowRight size={18} aria-hidden="true" />
        </button> :
        <fieldset><legend>{feast.question}</legend><div>{feast.gifts.map((option, i) => {
          const Icon = icons[i];
          return <button key={option.name} type="button" onClick={() => move(step, i)}>
            <Icon size={19} aria-hidden="true" />{option.name}
          </button>; })}</div></fieldset>}
      {demo && <small>Demo only · Your daybook stays unchanged</small>}
    </div>
  </dialog>;
}
