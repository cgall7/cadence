import type { ReactNode } from 'react'

export function SeasonArt({ season, week = 1 }: { season: string; week?: number }) {
  if (season !== 'advent') {
    return <div className="db-season-photo" aria-hidden="true" />
  }
  return <div className="db-sculpture" aria-hidden="true">
    {[1, 2, 3, 4].map(number => <span className="db-candle" key={number} data-lit={number <= week}>
      <i className="db-wick" />{number <= week && <i className="db-flame" />}
    </span>)}
  </div>
}

export function DevotionRibbon({ day, children }: { day: number; children?: ReactNode }) {
  return <details className="db-ribbon"><summary>
    <svg width="18" height="20" viewBox="0 0 18 20" fill="none" aria-hidden="true"><path d="M9 2 16 5v5q-1 5-7 8-6-3-7-8V5Z M9 6v7 M6 9h6" stroke="currentColor"/></svg>
    St. Michael’s Lent · Day {day}
  </summary>{children}</details>
}
