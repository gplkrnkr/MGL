import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { apiErrorMessage, getEmployerProfile, inviteToJob, listMyJobs, listPastHires } from '../../api/client'
import type { Job, PastHire } from '../../api/types'
import { PortalLayout } from '../../components/PortalLayout'
import { Stars } from '../../components/ratings/Stars'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { ErrorBanner } from '../../components/ui/ErrorBanner'
import { availabilityLabel } from '../../lib/availability'
import { rebookMessage, whatsappLink } from '../../lib/whatsapp'
import { employerNavItems } from './nav'

const monthYear = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })

function PastHireCard({ hire, openJobs, company }: { hire: PastHire; openJobs: Job[]; company: string }) {
  const queryClient = useQueryClient()
  const [jobId, setJobId] = useState(openJobs[0]?.id ?? '')
  const job = openJobs.find((j) => j.id === jobId)
  const invited = job ? hire.invitedJobIds.includes(job.id) : false
  const invite = useMutation({
    mutationFn: () => inviteToJob(jobId, hire.workerProfileId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['past-hires'] }),
  })
  const name = hire.fullName || hire.workerId || 'Worker'
  const startsWhen = availabilityLabel(hire.availability)

  return (
    <Card className="flex flex-col gap-2">
      <div>
        <p className="font-semibold text-text">{name}</p>
        <p className="text-sm text-text-muted">
          {hire.phone} · {hire.workerId ?? 'No worker ID'}
        </p>
        {hire.skills.length > 0 && <p className="text-sm text-text-muted">{hire.skills.join(', ')}</p>}
        <p className="text-sm text-text">
          {hire.jobsCompleted} {hire.jobsCompleted === 1 ? 'job' : 'jobs'} done for you · last: {hire.lastJobTitle},{' '}
          {monthYear(hire.lastCompletedAt)}
        </p>
        {hire.myLastRating !== null && (
          <p className="text-sm text-text-muted">
            Your rating: <Stars value={hire.myLastRating} />
          </p>
        )}
        {startsWhen && <p className="text-sm text-text-muted">Can start: {startsWhen}</p>}
      </div>

      {openJobs.length === 0 ? (
        <p className="text-sm text-text-muted">
          <Link to="/employer/jobs/new" className="text-primary font-semibold underline">
            Post a job first
          </Link>{' '}
          to rebook {name}.
        </p>
      ) : (
        <div className="flex flex-col gap-2 pt-2 border-t border-border">
          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-text">Rebook for</span>
            <select
              className="h-10 px-2 rounded-md border border-border bg-background text-sm text-text"
              value={jobId}
              onChange={(e) => {
                invite.reset()
                setJobId(e.target.value)
              }}
            >
              {openJobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title}
                  {j.location ? ` · ${j.location}` : ''}
                </option>
              ))}
            </select>
          </label>
          {job && (
            <div className="flex flex-wrap gap-2">
              <a
                href={whatsappLink(hire.phone, rebookMessage(hire.fullName, job, company))}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center h-10 px-4 rounded-lg bg-success text-text-inverse text-sm font-semibold"
              >
                Message on WhatsApp
              </a>
              <Button
                variant="secondary"
                onClick={() => invite.mutate()}
                disabled={invited || invite.isPending}
                className="w-fit"
              >
                {invited ? 'Invited on MGL' : invite.isPending ? 'Inviting…' : 'Invite on MGL'}
              </Button>
            </div>
          )}
          <p className="text-xs text-text-muted">
            WhatsApp opens a chat with the message and job link written for you. An MGL invite shows on
            their jobs page next time they sign in.
          </p>
          {invite.isError && (
            <ErrorBanner message={apiErrorMessage(invite.error, "Couldn't send the invite. Try again.")} />
          )}
        </div>
      )}
    </Card>
  )
}

/** /employer/past-hires: workers who finished a job for this employer, to rebook them. */
export function PastHires() {
  const { data: hires, isLoading, isError } = useQuery({ queryKey: ['past-hires'], queryFn: listPastHires })
  const { data: jobs } = useQuery({ queryKey: ['my-jobs'], queryFn: listMyJobs })
  const { data: company } = useQuery({ queryKey: ['employer-me'], queryFn: getEmployerProfile })
  const openJobs = (jobs ?? []).filter((j) => j.status === 'open')

  return (
    <PortalLayout title="Hire workers" homeTo="/employer" navItems={employerNavItems}>
      <h1 className="text-2xl font-bold text-text mb-1">Past hires</h1>
      <p className="text-text-muted mb-4 max-w-2xl">
        Workers who finished a job for you. Rebook them for one of your open jobs by WhatsApp or with
        an invite on MGL.
      </p>
      {isLoading && <p className="text-text-muted">Loading…</p>}
      {isError && <ErrorBanner message="Couldn't load your past hires. Try refreshing the page." />}
      <div className="flex flex-col gap-3 max-w-2xl">
        {hires?.map((hire) => (
          <PastHireCard
            key={hire.workerProfileId}
            hire={hire}
            openJobs={openJobs}
            company={company?.companyName ?? ''}
          />
        ))}
      </div>
      {hires && hires.length === 0 && (
        <p className="text-text-muted">
          No past hires yet. When you mark an accepted applicant's job as completed, they appear here.
        </p>
      )}
    </PortalLayout>
  )
}
