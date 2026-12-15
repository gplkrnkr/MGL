import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as apiClient from '../../api/client'
import type { EmployerProfile, Job, PastHire } from '../../api/types'
import { AuthProvider } from '../../context/AuthContext'
import { PastHires } from './PastHires'

vi.mock('../../api/client')

const hire: PastHire = {
  workerProfileId: 'w1',
  workerId: 'MGL-00001',
  fullName: 'Ravi Kumar',
  phone: '+919800000001',
  skills: ['Mason'],
  availability: 'immediately',
  jobsCompleted: 2,
  lastJobTitle: 'Site mason',
  lastCompletedAt: '2026-12-01T00:00:00Z',
  myLastRating: 5,
  invitedJobIds: [],
}

const job = (id: string, title: string, status: Job['status'] = 'open') =>
  ({ id, title, location: 'Chennai', status }) as Job

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <AuthProvider>
          <PastHires />
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('PastHires', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(apiClient.getEmployerProfile).mockResolvedValue({ companyName: 'Acme Builders' } as EmployerProfile)
  })

  it('offers WhatsApp and an MGL invite for an open job', async () => {
    vi.mocked(apiClient.listPastHires).mockResolvedValue([hire])
    vi.mocked(apiClient.listMyJobs).mockResolvedValue([job('j1', 'Old job', 'closed'), job('j2', 'New tower')])
    vi.mocked(apiClient.inviteToJob).mockResolvedValue({})
    renderPage()

    expect(await screen.findByText('Ravi Kumar')).toBeInTheDocument()
    expect(screen.getByText(/2 jobs done for you/)).toBeInTheDocument()
    const whatsapp = await screen.findByRole('link', { name: 'Message on WhatsApp' })
    const href = whatsapp.getAttribute('href')!
    expect(href.startsWith('https://wa.me/919800000001?text=')).toBe(true)
    expect(decodeURIComponent(href)).toContain('https://mygrandlabour.com/jobs/j2')
    expect(decodeURIComponent(href)).toContain('Acme Builders')
    expect(screen.queryByRole('option', { name: /Old job/ })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Invite on MGL' }))
    await waitFor(() => expect(apiClient.inviteToJob).toHaveBeenCalled())
    expect(vi.mocked(apiClient.inviteToJob).mock.calls[0]).toEqual(['j2', 'w1'])
  })

  it('shows already-invited jobs and asks for a job when none are open', async () => {
    vi.mocked(apiClient.listPastHires).mockResolvedValue([{ ...hire, invitedJobIds: ['j2'] }])
    vi.mocked(apiClient.listMyJobs).mockResolvedValue([job('j2', 'New tower')])
    renderPage()
    expect(await screen.findByRole('button', { name: 'Invited on MGL' })).toBeDisabled()
  })

  it('asks for an open job first', async () => {
    vi.mocked(apiClient.listPastHires).mockResolvedValue([hire])
    vi.mocked(apiClient.listMyJobs).mockResolvedValue([])
    renderPage()
    expect(await screen.findByRole('link', { name: 'Post a job first' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Message on WhatsApp' })).not.toBeInTheDocument()
  })
})
