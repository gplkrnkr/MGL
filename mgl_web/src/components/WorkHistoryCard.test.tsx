import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as apiClient from '../api/client'
import { WorkHistoryCard } from './WorkHistoryCard'

vi.mock('../api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/client')>()),
  getMyWorkHistory: vi.fn(),
}))

function renderCard() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <WorkHistoryCard />
    </QueryClientProvider>,
  )
}

describe('WorkHistoryCard', () => {
  beforeEach(() => vi.resetAllMocks())

  it('explains the empty state', async () => {
    vi.mocked(apiClient.getMyWorkHistory).mockResolvedValue([])
    renderCard()
    expect(await screen.findByText(/No completed jobs yet/)).toBeInTheDocument()
  })

  it('lists completed jobs', async () => {
    vi.mocked(apiClient.getMyWorkHistory).mockResolvedValue([
      {
        applicationId: 'MGL-APP-1',
        jobTitle: 'Warehouse loader',
        employerName: 'Acme Logistics',
        location: 'Hosur',
        completedAt: '2026-12-01T00:00:00Z',
      },
    ])
    renderCard()
    expect(await screen.findByText('Warehouse loader')).toBeInTheDocument()
    expect(screen.getByText(/Acme Logistics · Hosur · Completed/)).toBeInTheDocument()
  })
})
