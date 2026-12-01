'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { mountWreath } from './advent-wreath-renderer';
import './advent-wreath.css';

export default function AdventWreath({ week, feedback, children }: {
  week: number;
  feedback: { sequence: number; amount: number } | null;
  children: ReactNode;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<ReturnType<typeof mountWreath> | null>(null);
  const latestWeek = useRef(week);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let cancelled = false;
    void import('./advent-wreath-renderer').then(({ mountWreath }) => {
      if (cancelled) return;
      renderer.current = mountWreath(element, setReady);
      renderer.current.update(latestWeek.current);
      setReady(true);
    }).catch(() => {
      if (!cancelled) setReady(false);
    });
    return () => {
      cancelled = true;
      renderer.current?.dispose();
      renderer.current = null;
    };
  }, []);

  useEffect(() => {
    latestWeek.current = week;
    renderer.current?.update(week);
  }, [week]);

  useEffect(() => {
    if (feedback) renderer.current?.respond(feedback.amount);
  }, [feedback]);

  return <div className="db-wreath-scene" data-webgl={ready ? 'ready' : 'fallback'}>
    {children}
    <canvas ref={canvas} aria-hidden="true" />
  </div>;
}
