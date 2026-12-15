import type { RatingSummary } from '../../api/types'
import { tagLabel } from '../../lib/ratings'
import { Stars } from './Stars'

/** "4.5 ★★★★★ from 3 ratings" plus the most common tags. Revealed ratings only (the API decides). */
export function RatingSummaryView({ summary, empty }: { summary: RatingSummary | undefined; empty?: string }) {
  if (!summary || summary.count === 0 || summary.average === null) {
    return empty ? <p className="text-sm text-text-muted">{empty}</p> : null
  }
  return (
    <div className="flex flex-col gap-1">
      <p className="text-sm text-text">
        <span className="font-semibold">{summary.average.toFixed(1)}</span> <Stars value={summary.average} /> from{' '}
        {summary.count} {summary.count === 1 ? 'rating' : 'ratings'}
      </p>
      {summary.tags.length > 0 && (
        <ul className="flex flex-wrap gap-1">
          {summary.tags.slice(0, 4).map((t) => (
            <li key={t.tag} className="text-xs px-2 py-0.5 rounded-full bg-primary-light text-primary">
              {tagLabel(t.tag)} · {t.count}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
