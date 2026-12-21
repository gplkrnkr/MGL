import type { WorkHistoryEntry } from '../api/types'
import { tagLabel } from '../lib/ratings'
import { Stars } from './ratings/Stars'

const monthYear = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })

/** Jobs a worker finished through MGL, as confirmed by each employer. */
export function WorkHistoryList({ entries }: { entries: WorkHistoryEntry[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {entries.map((entry) => (
        <li key={entry.applicationId} className="text-sm">
          <p className="font-semibold text-text">{entry.jobTitle}</p>
          <p className="text-text-muted">
            {[entry.employerName, entry.location].filter(Boolean).join(' · ')}
            {entry.employerName || entry.location ? ' · ' : ''}
            Completed {monthYear(entry.completedAt)}
          </p>
          {entry.rating && (
            <p className="text-text-muted">
              Employer's rating: <Stars value={entry.rating.stars} />
              {entry.rating.tags.length > 0 && ` · ${entry.rating.tags.map(tagLabel).join(', ')}`}
            </p>
          )}
        </li>
      ))}
    </ul>
  )
}
