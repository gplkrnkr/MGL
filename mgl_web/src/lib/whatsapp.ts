import type { Job } from '../api/types'
import { SITE_URL } from './seo'

/** A wa.me link that opens a WhatsApp chat to `phone` with `text` already typed. */
export function whatsappLink(phone: string, text: string): string {
  return `https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`
}

/** The message an employer sends a past hire about a new job. */
export function rebookMessage(workerName: string, job: Pick<Job, 'id' | 'title' | 'location'>, company: string) {
  const hello = workerName ? `Hello ${workerName.split(' ')[0]},` : 'Hello,'
  const where = job.location ? ` in ${job.location}` : ''
  const from = company ? ` from ${company}` : ''
  return [
    `${hello} this is your employer${from}. We have new work for you: ${job.title}${where}.`,
    `See the job and apply on My Grand Labour: ${SITE_URL}/jobs/${job.id}`,
  ].join('\n')
}
