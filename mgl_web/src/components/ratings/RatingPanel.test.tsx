import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { RatingState } from '../../api/types'
import { EMPLOYER_TAGS } from '../../lib/ratings'
import { RatingPanel } from './RatingPanel'

const open: RatingState = {
  canRate: true,
  rateBy: '2026-12-29T00:00:00Z',
  revealed: false,
  myRating: null,
  theirRating: null,
}

function renderPanel(state: RatingState, submit = vi.fn().mockResolvedValue({}), onDone = vi.fn()) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <RatingPanel state={state} subject="the employer" tagOptions={EMPLOYER_TAGS} submit={submit} onDone={onDone} />
    </QueryClientProvider>,
  )
  return { submit, onDone }
}

describe('RatingPanel', () => {
  it('needs stars before submitting, then sends stars and tags', async () => {
    const { submit, onDone } = renderPanel(open)
    const button = screen.getByRole('button', { name: 'Submit rating' })
    expect(button).toBeDisabled()

    fireEvent.click(screen.getByRole('radio', { name: '4 stars' }))
    fireEvent.click(screen.getByRole('button', { name: 'Paid on time' }))
    fireEvent.click(screen.getByRole('button', { name: 'Safe workplace' }))
    fireEvent.click(screen.getByRole('button', { name: 'Safe workplace' }))
    fireEvent.click(button)

    await waitFor(() => expect(submit).toHaveBeenCalled())
    expect(submit.mock.calls[0][0]).toEqual({ stars: 4, tags: ['paid_on_time'] })
    await waitFor(() => expect(onDone).toHaveBeenCalled())
  })

  it("keeps the other side's rating hidden until revealed", () => {
    renderPanel({
      ...open,
      canRate: false,
      myRating: { stars: 5, tags: ['paid_on_time'], createdAt: '2026-12-15T00:00:00Z' },
    })
    expect(screen.getByText('You rated:')).toBeInTheDocument()
    expect(screen.getByText(/Shown to them when they rate you too/)).toBeInTheDocument()
    expect(screen.queryByText('They rated you:')).not.toBeInTheDocument()
  })

  it('shows both ratings once revealed', () => {
    renderPanel({
      ...open,
      canRate: false,
      revealed: true,
      myRating: { stars: 5, tags: [], createdAt: '2026-12-15T00:00:00Z' },
      theirRating: { stars: 3, tags: ['on_time'], createdAt: '2026-12-16T00:00:00Z' },
    })
    expect(screen.getByText('They rated you:')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: '3 out of 5 stars' })).toBeInTheDocument()
    expect(screen.getByText(/On time/)).toBeInTheDocument()
  })

  it('says when the window has closed without a rating', () => {
    renderPanel({ ...open, canRate: false, revealed: true })
    expect(screen.getByText('The 14 days to rate this job have ended.')).toBeInTheDocument()
    expect(screen.getByText("They didn't rate you.")).toBeInTheDocument()
  })
})
