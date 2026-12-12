import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { AxiosError, AxiosHeaders } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as apiClient from '../api/client'
import type { Profile } from '../api/types'
import { ResumeCard } from './ResumeCard'

vi.mock('../api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/client')>()),
  uploadResume: vi.fn(),
  deleteResume: vi.fn(),
}))

const auth = vi.hoisted(() => ({ profile: null as Partial<Profile> | null, refresh: vi.fn() }))
vi.mock('../context/AuthContext', () => ({ useAuth: () => auth }))

function renderCard() {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <ResumeCard />
    </QueryClientProvider>,
  )
}

const pick = (name: string, size = 1000) =>
  fireEvent.change(screen.getByLabelText('Choose resume file'), {
    target: { files: [new File([new Uint8Array(size)], name)] },
  })

describe('ResumeCard', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    auth.profile = { phone: '+919800000001', resumeUrl: null, resumeFileName: null, resumeUploadedAt: null }
  })

  it('only offers PDF and Word files in the picker', () => {
    renderCard()
    expect(screen.getByLabelText('Choose resume file')).toHaveAttribute('accept', expect.stringContaining('.docx'))
    expect(screen.getByLabelText('Choose resume file').getAttribute('accept')).not.toMatch(/image|\.doc,/)
    expect(screen.getByText('No resume uploaded yet.')).toBeInTheDocument()
  })

  it('uploads a PDF and refreshes the profile', async () => {
    vi.mocked(apiClient.uploadResume).mockResolvedValue({} as Profile)
    renderCard()
    pick('Ravi CV.pdf')
    await waitFor(() => expect(apiClient.uploadResume).toHaveBeenCalled())
    expect(vi.mocked(apiClient.uploadResume).mock.calls[0][0].name).toBe('Ravi CV.pdf')
    await waitFor(() => expect(auth.refresh).toHaveBeenCalled())
    expect(await screen.findByText('Resume saved.')).toBeInTheDocument()
  })

  it('refuses other formats without uploading', () => {
    renderCard()
    pick('cv.exe')
    expect(screen.getByText(/Only PDF and Word/)).toBeInTheDocument()
    pick('cv.doc')
    expect(screen.getByText(/save it as \.docx or PDF/)).toBeInTheDocument()
    expect(apiClient.uploadResume).not.toHaveBeenCalled()
  })

  it("shows the API's reason when it refuses a file", async () => {
    const detail = "This Word file contains macros, so it can't be uploaded."
    vi.mocked(apiClient.uploadResume).mockRejectedValue(
      new AxiosError('422', 'ERR_BAD_REQUEST', undefined, undefined, {
        status: 422,
        statusText: '',
        headers: {},
        config: { headers: new AxiosHeaders() },
        data: { detail },
      }),
    )
    renderCard()
    pick('cv.docx')
    expect(await screen.findByText(detail)).toBeInTheDocument()
  })

  it('shows the current resume as a download and removes it', async () => {
    auth.profile = {
      ...auth.profile,
      resumeUrl: '/files/resumes/a.pdf?exp=1&sig=x&name=Ravi%20CV.pdf',
      resumeFileName: 'Ravi CV.pdf',
      resumeUploadedAt: '2026-12-12T00:00:00Z',
    }
    vi.mocked(apiClient.deleteResume).mockResolvedValue({} as Profile)
    renderCard()
    const link = screen.getByRole('link', { name: 'Ravi CV.pdf' })
    expect(link).toHaveAttribute('href', expect.stringContaining('/files/resumes/a.pdf'))
    expect(link).toHaveAttribute('download', 'Ravi CV.pdf')
    expect(screen.getByRole('button', { name: 'Replace resume' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Remove' }))
    await waitFor(() => expect(apiClient.deleteResume).toHaveBeenCalled())
    await waitFor(() => expect(auth.refresh).toHaveBeenCalled())
  })
})
