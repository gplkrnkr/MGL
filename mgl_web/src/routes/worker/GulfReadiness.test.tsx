import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as apiClient from '../../api/client'
import type { GulfReadiness as Readiness } from '../../api/types'
import { readinessScore } from '../../lib/gulfReadiness'
import { GulfReadiness } from './GulfReadiness'

vi.mock('../../api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../api/client')>()),
  getGulfReadiness: vi.fn(),
  saveGulfReadiness: vi.fn(),
}))
vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ profile: { phone: '+919800000001' }, logout: vi.fn() }),
}))

const item = (key: string, label: string, required: boolean, done = false) => ({
  key,
  label,
  required,
  typicalTime: '1-2 days',
  done,
})

const readiness = (done: string[] = []): Readiness => {
  const items = [
    item('passport', 'Valid passport', true),
    item('medical', 'Medical fitness certificate', true),
    item('insurance', 'Overseas travel insurance', false),
  ].map((i) => ({ ...i, done: done.includes(i.key) }))
  return { items, score: readinessScore(items, new Set(done)), updatedAt: done.length ? '2026-12-12T00:00:00Z' : null }
}

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <GulfReadiness />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('readinessScore', () => {
  it('counts required items double and rounds down', () => {
    const items = readiness().items
    expect(readinessScore(items, new Set())).toBe(0)
    expect(readinessScore(items, new Set(['passport']))).toBe(40)
    expect(readinessScore(items, new Set(['insurance']))).toBe(20)
    expect(readinessScore(items, new Set(['passport', 'medical', 'insurance']))).toBe(100)
  })
})

describe('GulfReadiness page', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('shows the saved checklist and the next steps', async () => {
    vi.mocked(apiClient.getGulfReadiness).mockResolvedValue(readiness(['passport']))
    renderPage()

    expect(await screen.findByTestId('gulf-score')).toHaveTextContent('40%')
    expect(screen.getByLabelText(/valid passport/i)).toBeChecked()
    expect(screen.getByRole('listitem')).toHaveTextContent('Medical fitness certificate')
    // Nothing changed yet, so there's nothing to save.
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
  })

  it('updates the score as boxes are ticked and saves them', async () => {
    vi.mocked(apiClient.getGulfReadiness).mockResolvedValue(readiness())
    vi.mocked(apiClient.saveGulfReadiness).mockResolvedValue(readiness(['passport', 'medical']))
    renderPage()

    fireEvent.click(await screen.findByLabelText(/valid passport/i))
    fireEvent.click(screen.getByLabelText(/medical fitness/i))
    expect(screen.getByTestId('gulf-score')).toHaveTextContent('80%')
    expect(screen.getByText(/you have every required document/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(apiClient.saveGulfReadiness).toHaveBeenCalled())
    expect(vi.mocked(apiClient.saveGulfReadiness).mock.calls[0][0].sort()).toEqual(['medical', 'passport'])
    expect(await screen.findByText('Saved.')).toBeInTheDocument()
  })

  it('makes no fee or price promises', async () => {
    vi.mocked(apiClient.getGulfReadiness).mockResolvedValue(readiness())
    const { container } = renderPage()
    await screen.findByTestId('gulf-score')
    expect(container.textContent).not.toMatch(/₹|USD|placement fee/i)
  })
})
