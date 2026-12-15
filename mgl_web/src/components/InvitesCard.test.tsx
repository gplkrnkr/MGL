import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as apiClient from '../api/client'
import type { Job } from '../api/types'
import { InvitesCard } from './InvitesCard'

vi.mock('../api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/client')>()),
  listMyInvites: vi.fn(),
  dismissInvite: vi.fn(),
}))

function renderCard() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <InvitesCard />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('InvitesCard', () => {
  beforeEach(() => vi.resetAllMocks())

  it('renders nothing without invites', async () => {
    vi.mocked(apiClient.listMyInvites).mockResolvedValue([])
    const { container } = renderCard()
    await waitFor(() => expect(apiClient.listMyInvites).toHaveBeenCalled())
    expect(container).toBeEmptyDOMElement()
  })

  it('lists invites and dismisses one', async () => {
    const job = { id: 'j1', title: 'Site mason', employerName: 'Acme Builders', location: 'Chennai' } as Job
    vi.mocked(apiClient.listMyInvites).mockResolvedValueOnce([{ id: 'i1', job, invitedAt: '2026-12-15T00:00:00Z' }])
    vi.mocked(apiClient.listMyInvites).mockResolvedValue([])
    vi.mocked(apiClient.dismissInvite).mockResolvedValue(undefined)
    renderCard()

    expect(await screen.findByText('Site mason')).toBeInTheDocument()
    expect(screen.getByText('Acme Builders · Chennai')).toBeInTheDocument()
    expect(screen.getByRole('link')).toHaveAttribute('href', '/jobs/j1')
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss invitation for Site mason' }))
    await waitFor(() => expect(apiClient.dismissInvite).toHaveBeenCalled())
    expect(vi.mocked(apiClient.dismissInvite).mock.calls[0][0]).toBe('i1')
  })
})
