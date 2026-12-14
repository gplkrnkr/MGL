import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as apiClient from '../api/client'
import type { Document } from '../api/types'
import { DocumentsCard } from './DocumentsCard'

vi.mock('../api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/client')>()),
  listDocuments: vi.fn(),
  uploadDocument: vi.fn(),
  deleteDocument: vi.fn(),
}))

const doc: Document = {
  id: 'd1',
  profileId: 'p1',
  docType: 'id_proof',
  fileUrl: '/files/documents/a.pdf?exp=1&sig=x',
  status: 'pending',
  uploadedAt: '2026-12-15T00:00:00Z',
}

function renderCard() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <DocumentsCard />
    </QueryClientProvider>,
  )
}

describe('DocumentsCard', () => {
  beforeEach(() => vi.resetAllMocks())

  it('says when there are no documents yet', async () => {
    vi.mocked(apiClient.listDocuments).mockResolvedValue([])
    renderCard()
    expect(await screen.findByText('No documents uploaded yet.')).toBeInTheDocument()
  })

  it('lists documents with a view link and deletes one', async () => {
    vi.mocked(apiClient.listDocuments).mockResolvedValueOnce([doc]).mockResolvedValue([])
    vi.mocked(apiClient.deleteDocument).mockResolvedValue(undefined)
    renderCard()

    const link = await screen.findByRole('link', { name: 'ID proof' })
    expect(link).toHaveAttribute('href', expect.stringContaining('/files/documents/a.pdf'))

    fireEvent.click(screen.getByRole('button', { name: /^Delete ID proof/ }))
    await waitFor(() => expect(apiClient.deleteDocument).toHaveBeenCalled())
    expect(vi.mocked(apiClient.deleteDocument).mock.calls[0][0]).toBe('d1')
    expect(await screen.findByText('No documents uploaded yet.')).toBeInTheDocument()
  })

  it('uploads a file with the chosen document type', async () => {
    vi.mocked(apiClient.listDocuments).mockResolvedValue([])
    vi.mocked(apiClient.uploadDocument).mockResolvedValue(doc)
    renderCard()
    fireEvent.change(screen.getByLabelText('Document type'), { target: { value: 'certificate' } })
    fireEvent.change(screen.getByLabelText('Choose document file'), {
      target: { files: [new File([new Uint8Array(10)], 'cert.pdf')] },
    })
    await waitFor(() => expect(apiClient.uploadDocument).toHaveBeenCalled())
    expect(vi.mocked(apiClient.uploadDocument).mock.calls[0][0]).toBe('certificate')
    expect(await screen.findByText('Document saved.')).toBeInTheDocument()
  })
})
