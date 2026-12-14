import { useMutation } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { apiErrorMessage, deleteResume, uploadResume } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { fileHref, MAX_RESUME_MB, RESUME_ACCEPT, resumeFileProblem } from '../lib/resume'
import { Button } from './ui/Button'
import { Card } from './ui/Card'
import { ErrorBanner } from './ui/ErrorBanner'

/** The worker's resume: upload, download, replace or remove. Employers see it once they accept the worker. */
export function ResumeCard() {
  const { profile, refresh } = useAuth()
  const inputRef = useRef<HTMLInputElement>(null)
  const [problem, setProblem] = useState<string | null>(null)

  const uploadMutation = useMutation({
    mutationFn: uploadResume,
    onSuccess: () => refresh(),
  })
  const removeMutation = useMutation({
    mutationFn: deleteResume,
    onSuccess: () => refresh(),
  })

  if (!profile) return null

  const busy = uploadMutation.isPending || removeMutation.isPending
  const error =
    problem ??
    (uploadMutation.isError
      ? apiErrorMessage(uploadMutation.error, "Couldn't upload your resume. Try again.")
      : removeMutation.isError
        ? apiErrorMessage(removeMutation.error, "Couldn't remove your resume. Try again.")
        : null)

  const onFile = (file: File | undefined) => {
    if (inputRef.current) inputRef.current.value = ''
    if (!file) return
    uploadMutation.reset()
    removeMutation.reset()
    const issue = resumeFileProblem(file)
    setProblem(issue)
    if (!issue) uploadMutation.mutate(file)
  }

  return (
    <Card className="max-w-md flex flex-col gap-3 mt-4">
      <h2 className="text-lg font-bold text-text">Resume</h2>
      <p className="text-sm text-text-muted">
        PDF or Word (.docx), up to {MAX_RESUME_MB} MB. Employers see it once they accept your application.
      </p>

      {profile.resumeUrl ? (
        <div className="flex flex-col gap-1">
          <a
            href={fileHref(profile.resumeUrl)}
            download={profile.resumeFileName ?? true}
            className="font-semibold text-primary underline break-all"
          >
            {profile.resumeFileName ?? 'Resume'}
          </a>
          {profile.resumeUploadedAt && (
            <span className="text-xs text-text-muted">
              Uploaded {new Date(profile.resumeUploadedAt).toLocaleDateString()}
            </span>
          )}
        </div>
      ) : (
        <p className="text-sm text-text">No resume uploaded yet.</p>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={RESUME_ACCEPT}
        className="hidden"
        aria-label="Choose resume file"
        onChange={(e) => onFile(e.target.files?.[0])}
      />
      <div className="flex gap-2 flex-wrap">
        <Button onClick={() => inputRef.current?.click()} disabled={busy} className="w-fit">
          {uploadMutation.isPending ? 'Checking and uploading…' : profile.resumeUrl ? 'Replace resume' : 'Upload resume'}
        </Button>
        {profile.resumeUrl && (
          <Button
            variant="secondary"
            onClick={() => {
              setProblem(null)
              uploadMutation.reset()
              removeMutation.mutate()
            }}
            disabled={busy}
            className="w-fit"
          >
            {removeMutation.isPending ? 'Removing…' : 'Remove'}
          </Button>
        )}
      </div>
      {uploadMutation.isSuccess && !problem && <p className="text-sm text-success">Resume saved.</p>}
      {error && <ErrorBanner message={error} />}
    </Card>
  )
}
