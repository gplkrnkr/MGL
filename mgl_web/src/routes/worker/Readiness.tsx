import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { apiErrorMessage, getReadiness, saveReadiness } from '../../api/client'
import { PortalLayout } from '../../components/PortalLayout'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { ErrorBanner } from '../../components/ui/ErrorBanner'
import { readinessScore } from '../../lib/readiness'
import { workerNavItems } from './nav'

/**
 * /worker/readiness: the worker picks a destination (a Gulf country, Malaysia, Japan…),
 * ticks off the documents they have for it and saves. Ticks are stored per worker, so a passport
 * ticked for the UAE is still ticked for Saudi Arabia.
 */
export function OverseasReadiness() {
  const queryClient = useQueryClient()
  // Undefined until the worker picks one: the server then sends the country they last saved.
  const [country, setCountry] = useState<string | undefined>(undefined)
  const queryKey = ['readiness', country ?? 'last-saved']
  const query = useQuery({
    queryKey,
    queryFn: () => getReadiness(country),
    // Keep the old list on screen while the next country loads.
    placeholderData: (previous) => previous,
  })
  const [done, setDone] = useState<Set<string>>(new Set())

  // Take the saved ticks while rendering, not in an effect: an effect runs after the page has
  // already been drawn once with nothing ticked and a score of 0%.
  const [loaded, setLoaded] = useState<typeof query.data>(undefined)
  if (query.data && query.data !== loaded) {
    setLoaded(query.data)
    setDone(new Set(query.data.items.filter((i) => i.done).map((i) => i.key)))
  }

  const saveMutation = useMutation({
    mutationFn: ({ code, keys }: { code: string; keys: string[] }) => saveReadiness(code, keys),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKey, data)
      // Shared items (passport, police certificate…) show on other countries' lists too.
      void queryClient.invalidateQueries({
        queryKey: ['readiness'],
        predicate: (q) => q.queryKey[1] !== queryKey[1],
      })
    },
  })

  const toggle = (key: string) => {
    saveMutation.reset()
    setDone((current) => {
      const next = new Set(current)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const items = query.data?.items ?? []
  const score = readinessScore(items, done)
  const savedDone = new Set(items.filter((i) => i.done).map((i) => i.key))
  const unsaved = items.some((i) => done.has(i.key) !== savedDone.has(i.key))
  const missingRequired = items.filter((i) => i.required && !done.has(i.key))
  const missingOptional = items.filter((i) => !i.required && !done.has(i.key))
  const switching = query.isPlaceholderData
  const shownCountry = query.data?.country ?? ''

  return (
    <PortalLayout title="Find work" homeTo="/jobs" navItems={workerNavItems}>
      <h1 className="text-2xl font-bold text-text mb-1">Overseas job readiness</h1>

      {query.isPending && <p className="text-text-muted">Loading your checklist…</p>}
      {query.isError && (
        <ErrorBanner message={apiErrorMessage(query.error, "Couldn't load your checklist. Try again.")} />
      )}

      {query.data && (
        <div className={`max-w-xl flex flex-col gap-4 ${switching ? 'opacity-60' : ''}`} aria-busy={switching}>
          <p className="text-text-muted">
            {query.data.intro} We save your list so you can come back to it.
          </p>

          {/* An older server sends no list of countries: then there is nothing to pick. */}
          {query.data.countries && query.data.countries.length > 0 && (
            <label className="flex flex-col gap-1">
              <span className="font-semibold text-text">Where do you want to work?</span>
              <select
                className="h-10 px-3 rounded-md border border-border bg-background text-text"
                value={country ?? query.data.country}
                onChange={(e) => {
                  saveMutation.reset()
                  setCountry(e.target.value)
                }}
                disabled={unsaved || saveMutation.isPending}
              >
                {query.data.countries.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </select>
              {unsaved && <span className="text-xs text-text-muted">Save your changes before you switch country.</span>}
            </label>
          )}

          <Card className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between">
              <span className="font-semibold text-text">Readiness score</span>
              <span className="text-3xl font-bold text-primary" data-testid="readiness-score">
                {score}%
              </span>
            </div>
            <div
              className="h-2 rounded-full bg-page overflow-hidden"
              role="progressbar"
              aria-label="Readiness score"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={score}
            >
              <div className="h-full bg-primary transition-all" style={{ width: `${score}%` }} />
            </div>
            {query.data.updatedAt && !unsaved && (
              <span className="text-xs text-text-muted">
                Saved {new Date(query.data.updatedAt).toLocaleDateString()}
              </span>
            )}
          </Card>

          <div className="flex flex-col gap-2">
            {items.map((item) => (
              <Card key={item.key} className="flex items-center justify-between gap-3">
                <label className="flex items-center gap-3 flex-1 cursor-pointer">
                  <input
                    type="checkbox"
                    className="h-5 w-5"
                    checked={done.has(item.key)}
                    onChange={() => toggle(item.key)}
                  />
                  <span>
                    <span className="font-semibold text-text block">{item.label}</span>
                    <span className="text-sm text-text-muted block">
                      Usually takes {item.typicalTime.toLowerCase()}
                    </span>
                    {item.note && <span className="text-sm text-text-muted block mt-1">{item.note}</span>}
                  </span>
                </label>
                <span className={`text-xs font-semibold ${item.required ? 'text-warning' : 'text-text-muted'}`}>
                  {item.required ? 'Required' : 'Helpful'}
                </span>
              </Card>
            ))}
          </div>

          <Card className="text-sm flex flex-col gap-1">
            <span className="font-semibold text-text">Next steps</span>
            {missingRequired.length === 0 ? (
              <span className="text-text-muted">
                You have every required document.
                {missingOptional.length > 0 &&
                  ` To stand out, also get: ${missingOptional.map((i) => i.label.toLowerCase()).join(', ')}.`}
              </span>
            ) : (
              <ul className="list-disc pl-5 text-text-muted">
                {missingRequired.map((item) => (
                  <li key={item.key}>
                    {item.label} (usually {item.typicalTime.toLowerCase()})
                  </li>
                ))}
              </ul>
            )}
            {missingRequired.length > 1 && (
              <span className="text-text-muted">You can work on these at the same time.</span>
            )}
            <span className="text-text-muted">
              Rules change and can depend on your job. Check the list with your employer, a
              registered recruiting agent or the country's embassy before you apply.
            </span>
          </Card>

          <div className="flex items-center gap-3">
            <Button
              onClick={() =>
                saveMutation.mutate({
                  code: shownCountry,
                  keys: items.filter((i) => done.has(i.key)).map((i) => i.key),
                })
              }
              disabled={saveMutation.isPending || !unsaved || switching}
            >
              {saveMutation.isPending ? 'Saving…' : 'Save'}
            </Button>
            {saveMutation.isSuccess && !unsaved && <span className="text-sm text-success">Saved.</span>}
          </div>
          {saveMutation.isError && (
            <ErrorBanner message={apiErrorMessage(saveMutation.error, "Couldn't save your checklist. Try again.")} />
          )}
        </div>
      )}
    </PortalLayout>
  )
}
