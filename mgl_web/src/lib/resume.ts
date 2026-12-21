import { API_ORIGIN } from './config'

/** What the file picker offers. The API decides for real: it reads the file's contents. */
export const RESUME_ACCEPT =
  '.pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document'

export const MAX_RESUME_MB = 5

/** A quick message for files the API would refuse anyway, or null to send it. */
export function resumeFileProblem(file: File): string | null {
  const name = file.name.toLowerCase()
  if (name.endsWith('.doc')) {
    return "Old Word (.doc) files can't be uploaded. Open it in Word, save it as .docx or PDF, and try again."
  }
  if (!name.endsWith('.pdf') && !name.endsWith('.docx')) {
    return 'Only PDF and Word (.docx) files can be uploaded as a resume.'
  }
  if (file.size > MAX_RESUME_MB * 1024 * 1024) {
    return `This file is too large. Resumes can be up to ${MAX_RESUME_MB} MB.`
  }
  if (file.size === 0) return 'This file is empty.'
  return null
}

/** Signed file links are relative to the API origin when stored locally, absolute on S3. */
export function fileHref(url: string): string {
  return /^https?:\/\//.test(url) ? url : `${API_ORIGIN}${url}`
}
