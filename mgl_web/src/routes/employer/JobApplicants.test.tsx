import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as apiClient from '../../api/client'
import type { Applicant, Job } from '../../api/types'
import { AuthProvider } from '../../context/AuthContext'
import { JobApplicants } from './JobApplicants'

vi.mock('../../api/client')

const base: Applicant = {
  id: 'a1',
  applicationId: 'APP-1',
  jobId: 'j1',
  status: 'submitted',
  appliedAt: '2026-12-15T00:00:00Z',
  workerId: 'MGL-00001',
  fullName: 'Ravi Kumar',
  phone: null,
  skills: ['Mason'],
  verificationStatus: 'pending',
  resumeUrl: null,
  resumeFileName: null,
  hasResume: true,
}

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/employer/jobs/j1/applicants']}>
        <AuthProvider>
          <Routes>
            <Route path="/employer/jobs/:jobId/applicants" element={<JobApplicants />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('JobApplicants', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(apiClient.getJob).mockResolvedValue({ id: 'j1', title: 'Mason' } as Job)
  })

  it('hides phone and resume until the employer accepts', async () => {
    vi.mocked(apiClient.listApplicants).mockResolvedValue([base])
    renderPage()
    expect(await screen.findByText('Ravi Kumar')).toBeInTheDocument()
    expect(screen.getByText('Accept this applicant to see their phone number and resume.')).toBeInTheDocument()
    expect(screen.queryByText('Download resume')).not.toBeInTheDocument()
  })

  it('shows phone and resume once accepted', async () => {
    vi.mocked(apiClient.listApplicants).mockResolvedValue([
      {
        ...base,
        status: 'accepted',
        phone: '+919800000001',
        resumeUrl: '/files/resumes/a.pdf?exp=1&sig=x',
        resumeFileName: 'Ravi CV.pdf',
      },
    ])
    renderPage()
    expect(await screen.findByText(/\+919800000001/)).toBeInTheDocument()
    expect(screen.getByText('Download resume')).toBeInTheDocument()
    expect(screen.queryByText(/Accept this applicant/)).not.toBeInTheDocument()
  })

  it('offers "completed" only for accepted applicants and asks first', async () => {
    vi.mocked(apiClient.listApplicants).mockResolvedValue([
      { ...base, id: 'a1', fullName: 'Ravi Kumar', status: 'under_review' },
      { ...base, id: 'a2', fullName: 'Mani S', status: 'accepted', phone: '+919800000002' },
    ])
    vi.mocked(apiClient.updateApplicantStatus).mockResolvedValue(base)
    renderPage()

    const ravi = await screen.findByLabelText('Status for Ravi Kumar')
    expect(ravi.querySelector('option[value="completed"]')).toBeNull()
    const mani = screen.getByLabelText('Status for Mani S')
    expect(mani.querySelector('option[value="completed"]')).not.toBeNull()

    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
    fireEvent.change(mani, { target: { value: 'completed' } })
    expect(apiClient.updateApplicantStatus).not.toHaveBeenCalled()
    fireEvent.change(mani, { target: { value: 'completed' } })
    await waitFor(() => expect(apiClient.updateApplicantStatus).toHaveBeenCalled())
    expect(vi.mocked(apiClient.updateApplicantStatus).mock.calls[0].slice(0, 2)).toEqual(['a2', 'completed'])
    confirm.mockRestore()
  })

  it('locks completed jobs and shows the work history', async () => {
    vi.mocked(apiClient.listApplicants).mockResolvedValue([
      {
        ...base,
        status: 'completed',
        phone: '+919800000001',
        workHistory: [
          {
            applicationId: 'MGL-APP-1',
            jobTitle: 'Site mason',
            employerName: 'Acme Builders',
            location: 'Chennai',
            completedAt: '2026-11-20T00:00:00Z',
          },
        ],
      },
    ])
    renderPage()
    expect(await screen.findByText('Locked. Contact MGL to change it.')).toBeInTheDocument()
    expect(screen.queryByLabelText('Status for Ravi Kumar')).not.toBeInTheDocument()
    expect(screen.getByText('Site mason')).toBeInTheDocument()
    expect(screen.getByText(/Acme Builders · Chennai · Completed/)).toBeInTheDocument()
  })

  it("shows the worker's rating summary and lets the employer rate a completed job", async () => {
    vi.mocked(apiClient.listApplicants).mockResolvedValue([
      {
        ...base,
        status: 'completed',
        phone: '+919800000001',
        ratingSummary: { average: 4.5, count: 2, tags: [{ tag: 'on_time', count: 2 }] },
        rating: { canRate: true, rateBy: '2026-12-29T00:00:00Z', revealed: false, myRating: null, theirRating: null },
      },
    ])
    vi.mocked(apiClient.rateWorker).mockResolvedValue(base)
    renderPage()
    expect(await screen.findByText('Rated by employers')).toBeInTheDocument()
    expect(screen.getByText(/On time · 2/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('radio', { name: '5 stars' }))
    fireEvent.click(screen.getByRole('button', { name: 'Would hire again' }))
    fireEvent.click(screen.getByRole('button', { name: 'Submit rating' }))
    await waitFor(() => expect(apiClient.rateWorker).toHaveBeenCalled())
    expect(vi.mocked(apiClient.rateWorker).mock.calls[0]).toEqual(['a1', { stars: 5, tags: ['would_hire_again'] }])
  })
})

