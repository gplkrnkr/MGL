import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { apiErrorMessage, deleteDocument, listDocuments, uploadDocument } from '../api/client'
import type { Document } from '../api/types'
import { fileHref } from '../lib/resume'
import { Badge } from './ui/Badge'
import { Button } from './ui/Button'
import { Card } from './ui/Card'
import { ErrorBanner } from './ui/ErrorBanner'

const DOC_TYPES: { value: Document['docType']; label: string }[] = [
  { value: 'id_proof', label: 'ID proof (Aadhaar, voter ID, licence…)' },
  { value: 'certificate', label: 'Certificate' },
  { value: 'other', label: 'Other' },
]

const docTypeLabel = (type: Document['docType']) =>
  ({ id_proof: 'ID proof', certificate: 'Certificate', other: 'Other document' })[type] ?? type

/** The worker's documents: see them, add more, or delete them. Only the worker and MGL staff see these. */
export function DocumentsCard() {
  const queryClient = useQueryClient()
  const inputRef = useRef<HTMLInputElement>(null)
  const [docType, setDocType] = useState<Document['docType']>('id_proof')

  const documentsQuery = useQuery({ queryKey: ['documents'], queryFn: listDocuments })
  const refreshList = () => queryClient.invalidateQueries({ queryKey: ['documents'] })

  const uploadMutation = useMutation({
    mutationFn: (file: File) => uploadDocument(docType, file),
    onSuccess: refreshList,
  })
  const deleteMutation = useMutation({ mutationFn: deleteDocument, onSuccess: refreshList })

  const busy = uploadMutation.isPending || deleteMutation.isPending
  const error = uploadMutation.isError
    ? apiErrorMessage(uploadMutation.error, "Couldn't upload the document. Try again.")
    : deleteMutation.isError
      ? apiErrorMessage(deleteMutation.error, "Couldn't delete the document. Try again.")
      : null

  const onFile = (file: File | undefined) => {
    if (inputRef.current) inputRef.current.value = ''
    if (!file) return
    deleteMutation.reset()
    uploadMutation.mutate(file)
  }

  const documents = documentsQuery.data ?? []

  return (
    <Card className="max-w-md flex flex-col gap-3 mt-4">
      <h2 className="text-lg font-bold text-text">My documents</h2>
      <p className="text-sm text-text-muted">
        Photos or PDFs of your ID and certificates. Only you and the MGL team checking them can see
        them. Employers can't.
      </p>

      {documentsQuery.isLoading && <p className="text-sm text-text-muted">Loading…</p>}
      {documentsQuery.isError && <ErrorBanner message="Couldn't load your documents. Try refreshing the page." />}
      {documentsQuery.isSuccess && documents.length === 0 && (
        <p className="text-sm text-text">No documents uploaded yet.</p>
      )}

      {documents.length > 0 && (
        <ul className="flex flex-col gap-2">
          {documents.map((doc) => (
            <li key={doc.id} className="flex items-center justify-between gap-2 text-sm">
              <div className="flex flex-col">
                <a
                  href={fileHref(doc.fileUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-primary underline"
                >
                  {docTypeLabel(doc.docType)}
                </a>
                <span className="text-xs text-text-muted">
                  Uploaded {new Date(doc.uploadedAt).toLocaleDateString()}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Badge status={doc.status} />
                <Button
                  variant="secondary"
                  onClick={() => {
                    uploadMutation.reset()
                    deleteMutation.mutate(doc.id)
                  }}
                  disabled={busy}
                  className="w-fit"
                  aria-label={`Delete ${docTypeLabel(doc.docType)} uploaded ${new Date(doc.uploadedAt).toLocaleDateString()}`}
                >
                  {deleteMutation.isPending && deleteMutation.variables === doc.id ? 'Deleting…' : 'Delete'}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-text">Document type</span>
        <select
          className="h-12 px-3 rounded-lg border border-border bg-background text-text focus:outline-none focus:border-primary"
          value={docType}
          onChange={(e) => setDocType(e.target.value as Document['docType'])}
        >
          {DOC_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </label>
      <input
        ref={inputRef}
        type="file"
        accept="image/*,.pdf"
        className="hidden"
        aria-label="Choose document file"
        onChange={(e) => onFile(e.target.files?.[0])}
      />
      <Button onClick={() => inputRef.current?.click()} disabled={busy} className="w-fit">
        {uploadMutation.isPending ? 'Uploading…' : 'Upload a document'}
      </Button>
      {uploadMutation.isSuccess && <p className="text-sm text-success">Document saved.</p>}
      {error && <ErrorBanner message={error} />}
    </Card>
  )
}
