import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { apiErrorMessage, type RatingInput } from '../../api/client'
import type { Rating, RatingState } from '../../api/types'
import { tagLabel } from '../../lib/ratings'
import { Button } from '../ui/Button'
import { ErrorBanner } from '../ui/ErrorBanner'
import { Stars } from './Stars'

interface Props {
  state: RatingState
  /** Who is being rated, e.g. "the worker" or "the employer". */
  subject: string
  /** Tag key → label, for the side being rated. */
  tagOptions: Record<string, string>
  submit: (rating: RatingInput) => Promise<unknown>
  onDone: () => void
}

const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString() : '')

function RatingLine({ label, rating }: { label: string; rating: Rating }) {
  return (
    <p className="text-sm text-text">
      {label} <Stars value={rating.stars} />
      {rating.tags.length > 0 && <span className="text-text-muted"> · {rating.tags.map(tagLabel).join(', ')}</span>}
    </p>
  )
}

/** Rate the other side of a completed job, or see both ratings once they are revealed. */
export function RatingPanel({ state, subject, tagOptions, submit, onDone }: Props) {
  const [stars, setStars] = useState(0)
  const [tags, setTags] = useState<string[]>([])
  const mutation = useMutation({ mutationFn: submit, onSuccess: onDone })

  const toggle = (tag: string) => setTags((t) => (t.includes(tag) ? t.filter((x) => x !== tag) : [...t, tag]))

  if (state.canRate) {
    return (
      <div className="flex flex-col gap-2 mt-2 p-3 rounded-lg border border-border">
        <p className="text-sm font-semibold text-text">Rate {subject}</p>
        <p className="text-xs text-text-muted">
          Neither of you sees the other's rating until you have both rated, or until {day(state.rateBy)}.
          You can't change it afterwards.
        </p>
        <div className="flex gap-1" role="radiogroup" aria-label="Stars">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={stars === n}
              aria-label={`${n} ${n === 1 ? 'star' : 'stars'}`}
              onClick={() => setStars(n)}
              className={`text-2xl leading-none ${n <= stars ? 'text-accent' : 'text-border'}`}
            >
              ★
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1">
          {Object.entries(tagOptions).map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={tags.includes(key)}
              onClick={() => toggle(key)}
              className={`text-xs px-2 py-1 rounded-full border ${
                tags.includes(key) ? 'bg-primary text-text-inverse border-primary' : 'border-border text-text'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <Button
          onClick={() => mutation.mutate({ stars, tags })}
          disabled={stars === 0 || mutation.isPending}
          className="w-fit"
        >
          {mutation.isPending ? 'Saving…' : 'Submit rating'}
        </Button>
        {mutation.isError && (
          <ErrorBanner message={apiErrorMessage(mutation.error, "Couldn't save your rating. Try again.")} />
        )}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-1 mt-2">
      {state.myRating ? (
        <RatingLine label="You rated:" rating={state.myRating} />
      ) : (
        <p className="text-sm text-text-muted">The 14 days to rate this job have ended.</p>
      )}
      {state.revealed && state.theirRating && <RatingLine label="They rated you:" rating={state.theirRating} />}
      {state.revealed && !state.theirRating && <p className="text-sm text-text-muted">They didn't rate you.</p>}
      {!state.revealed && state.myRating && (
        <p className="text-xs text-text-muted">
          Shown to them when they rate you too, or on {day(state.rateBy)}. Their rating of you appears then.
        </p>
      )}
    </div>
  )
}
