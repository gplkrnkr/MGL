import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as apiClient from '../../api/client'
import type { Readiness } from '../../api/types'
import { readinessScore } from '../../lib/readiness'
import { OverseasReadiness } from './Readiness'

vi.mock('../../api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../api/client')>()),
  getReadiness: vi.fn(),
  saveReadiness: vi.fn(),
}))
vi.mock('../../context/useAuth', () => ({
  useAuth: () => ({ profile: { phone: '+919800000001' }, logout: vi.fn() }),
}))

const item = (key: string, label: string, required: boolean, done = false) => ({
  key,
  label,
  required,
  typicalTime: '1-2 days',
  done,
})

const countries = [
  { code: 'GCC', name: 'Gulf (any country)' },
  { code: 'JP', name: 'Japan' },
]

const readiness = (done: string[] = [], country = 'GCC'): Readiness => {
  const base =
    country === 'JP'
      ? [
          item('passport', 'Valid passport', true),
          { ...item('japan_language', 'Japanese test: JFT-Basic or JLPT N4', true), note: 'Or JLPT N4.' },
        ]
      : [
          item('passport', 'Valid passport', true),
          item('medical', 'Medical fitness certificate', true),
          item('insurance', 'Overseas travel insurance', false),
        ]
  const items = base.map((i) => ({ ...i, done: done.includes(i.key) }))
  return {
    country,
    countryName: countries.find((c) => c.code === country)!.name,
    intro: `Planning to work in ${country}?`,
    countries,
    items,
    score: readinessScore(items, new Set(done)),
    updatedAt: done.length ? '2026-12-12T00:00:00Z' : null,
  }
}

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <OverseasReadiness />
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

describe('OverseasReadiness page', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('shows the saved checklist and the next steps', async () => {
    vi.mocked(apiClient.getReadiness).mockResolvedValue(readiness(['passport']))
    renderPage()

    expect(await screen.findByTestId('readiness-score')).toHaveTextContent('40%')
    expect(screen.getByLabelText(/valid passport/i)).toBeChecked()
    expect(screen.getByRole('listitem')).toHaveTextContent('Medical fitness certificate')
    // Nothing changed yet, so there's nothing to save.
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
  })

  it('never draws the saved checklist with a score of 0% first', async () => {
    vi.mocked(apiClient.getReadiness).mockResolvedValue(readiness(['passport']))
    const { container } = renderPage()
    const drawn: string[] = []
    const observer = new MutationObserver(() => {
      const score = container.querySelector('[data-testid="readiness-score"]')?.textContent
      if (score) drawn.push(score)
    })
    observer.observe(container, { childList: true, subtree: true, characterData: true })

    await screen.findByText('40%')
    observer.disconnect()
    expect(new Set(drawn)).toEqual(new Set(['40%']))
  })

  it('updates the score as boxes are ticked and saves them', async () => {
    vi.mocked(apiClient.getReadiness).mockResolvedValue(readiness())
    vi.mocked(apiClient.saveReadiness).mockResolvedValue(readiness(['passport', 'medical']))
    renderPage()

    fireEvent.click(await screen.findByLabelText(/valid passport/i))
    fireEvent.click(screen.getByLabelText(/medical fitness/i))
    expect(screen.getByTestId('readiness-score')).toHaveTextContent('80%')
    expect(screen.getByText(/you have every required document/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(apiClient.saveReadiness).toHaveBeenCalled())
    const [country, keys] = vi.mocked(apiClient.saveReadiness).mock.calls[0]
    expect(country).toBe('GCC')
    expect([...keys].sort()).toEqual(['medical', 'passport'])
    expect(await screen.findByText('Saved.')).toBeInTheDocument()
  })

  it('switches to another country and saves for that country', async () => {
    vi.mocked(apiClient.getReadiness).mockImplementation(async (code) =>
      code === 'JP' ? readiness(['passport'], 'JP') : readiness(['passport']),
    )
    vi.mocked(apiClient.saveReadiness).mockResolvedValue(readiness(['passport', 'japan_language'], 'JP'))
    renderPage()

    const picker = await screen.findByRole('combobox', { name: /where do you want to work/i })
    expect(picker).toHaveValue('GCC')
    fireEvent.change(picker, { target: { value: 'JP' } })

    const japanese = await screen.findByLabelText(/japanese test/i)
    expect(apiClient.getReadiness).toHaveBeenLastCalledWith('JP')
    expect(screen.getByText('Or JLPT N4.')).toBeInTheDocument()
    expect(screen.getByLabelText(/valid passport/i)).toBeChecked()

    fireEvent.click(japanese)
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(apiClient.saveReadiness).toHaveBeenCalled())
    const [country, keys] = vi.mocked(apiClient.saveReadiness).mock.calls[0]
    expect(country).toBe('JP')
    expect([...keys].sort()).toEqual(['japan_language', 'passport'])
  })

  it("won't switch country with unsaved ticks", async () => {
    vi.mocked(apiClient.getReadiness).mockResolvedValue(readiness())
    renderPage()

    fireEvent.click(await screen.findByLabelText(/valid passport/i))
    expect(screen.getByRole('combobox', { name: /where do you want to work/i })).toBeDisabled()
    expect(screen.getByText(/save your changes before you switch country/i)).toBeInTheDocument()
  })

  it('makes no fee or price promises', async () => {
    vi.mocked(apiClient.getReadiness).mockResolvedValue(readiness())
    const { container } = renderPage()
    await screen.findByTestId('readiness-score')
    expect(container.textContent).not.toMatch(/₹|USD|placement fee/i)
  })
})
