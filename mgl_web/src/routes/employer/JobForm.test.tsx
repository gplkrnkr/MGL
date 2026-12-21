import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as apiClient from '../../api/client'
import type { Job } from '../../api/types'
import { AuthProvider } from '../../context/AuthContext'
import { JobForm } from './JobForm'

vi.mock('../../api/client')

const job = {
  id: 'j1',
  title: 'Mason',
  description: 'Six months of work',
  location: 'Chennai',
  wageMin: 700,
  wageMax: 900,
  openings: 3,
  isUrgent: true,
  status: 'open',
} as Job

function renderAt(path: string, cached?: Job) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  if (cached) client.setQueryData(['job', cached.id], cached)
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <AuthProvider>
          <Link to="/employer/jobs/new">Go to new job</Link>
          <Routes>
            <Route path="/employer" element={<p>Dashboard</p>} />
            <Route path="/employer/jobs/new" element={<JobForm />} />
            <Route path="/employer/jobs/:jobId" element={<JobForm />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

const title = () => screen.getByLabelText('Title')

describe('JobForm', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    localStorage.clear()
    vi.mocked(apiClient.getJob).mockResolvedValue(job)
    vi.mocked(apiClient.updateJob).mockResolvedValue(job)
    vi.mocked(apiClient.createJob).mockResolvedValue(job)
  })

  it('posts a new job with the numbers as numbers', async () => {
    renderAt('/employer/jobs/new')
    expect(screen.getByRole('button', { name: 'Post job' })).toBeDisabled()
    fireEvent.change(title(), { target: { value: 'Welder' } })
    fireEvent.change(screen.getByLabelText('Wage max'), { target: { value: '1200' } })
    fireEvent.click(screen.getByRole('button', { name: 'Post job' }))
    await waitFor(() =>
      expect(apiClient.createJob).toHaveBeenCalledWith({
        title: 'Welder',
        description: '',
        location: '',
        wageMin: 0,
        wageMax: 1200,
        openings: 1,
        isUrgent: false,
      }),
    )
    expect(await screen.findByText('Dashboard')).toBeInTheDocument()
  })

  it('fills in the saved job and sends the change with everything else unchanged', async () => {
    renderAt('/employer/jobs/j1')
    await waitFor(() => expect(title()).toHaveValue('Mason'))
    fireEvent.change(screen.getByLabelText('Openings'), { target: { value: '5' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() =>
      expect(apiClient.updateJob).toHaveBeenCalledWith('j1', {
        title: 'Mason',
        description: 'Six months of work',
        location: 'Chennai',
        wageMin: 700,
        wageMax: 900,
        openings: 5,
        isUrgent: true,
      }),
    )
  })

  it("can't be saved before the job has loaded, and keeps what was typed meanwhile", async () => {
    let load!: (value: Job) => void
    vi.mocked(apiClient.getJob).mockReturnValue(new Promise((resolve) => (load = resolve)))
    renderAt('/employer/jobs/j1')
    fireEvent.change(title(), { target: { value: 'Senior mason' } })
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled()

    load(job)
    await waitFor(() => expect(screen.getByLabelText('Location')).toHaveValue('Chennai'))
    expect(title()).toHaveValue('Senior mason')
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled()
  })

  it('replaces an out-of-date cached job with the current one', async () => {
    renderAt('/employer/jobs/j1', { ...job, title: 'Old title' })
    expect(title()).toHaveValue('Old title')
    await waitFor(() => expect(title()).toHaveValue('Mason'))
  })

  it('says so when the job could not be loaded', async () => {
    vi.mocked(apiClient.getJob).mockRejectedValue(new Error('offline'))
    renderAt('/employer/jobs/j1')
    expect(await screen.findByText(/couldn't load this job/i)).toBeInTheDocument()
  })

  it('starts empty when going from editing a job to a new one', async () => {
    renderAt('/employer/jobs/j1')
    await waitFor(() => expect(title()).toHaveValue('Mason'))
    fireEvent.change(title(), { target: { value: 'Changed' } })
    fireEvent.click(screen.getByText('Go to new job'))
    expect(await screen.findByRole('button', { name: 'Post job' })).toBeInTheDocument()
    expect(title()).toHaveValue('')
  })
})
