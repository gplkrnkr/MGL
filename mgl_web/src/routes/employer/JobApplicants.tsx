import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { apiErrorMessage, getJob, listApplicants, rateWorker, updateApplicantStatus } from '../../api/client'
import { PortalLayout } from '../../components/PortalLayout'
import { Badge } from '../../components/ui/Badge'
import { Card } from '../../components/ui/Card'
import { RatingPanel } from '../../components/ratings/RatingPanel'
import { RatingSummaryView } from '../../components/ratings/RatingSummaryView'
import { WorkHistoryList } from '../../components/WorkHistoryList'
import { WORKER_TAGS } from '../../lib/ratings'
import { ErrorBanner } from '../../components/ui/ErrorBanner'
import type { Application } from '../../api/types'
import { fileHref } from '../../lib/resume'
import { employerNavItems } from './nav'

const STATUS_OPTIONS: Application['status'][] = ['under_review', 'accepted', 'rejected']

const COMPLETE_CONFIRM =
  "Mark this job completed? It's added to the worker's work history, and only MGL can undo it."

/** "completed" is offered only once the applicant is accepted. */
const optionsFor = (status: Application['status']): Application['status'][] =>
  status === 'accepted' ? [...STATUS_OPTIONS, 'completed'] : STATUS_OPTIONS

export function JobApplicants() {
  const { jobId } = useParams<{ jobId: string }>()
  const queryClient = useQueryClient()

  const { data: job } = useQuery({ queryKey: ['job', jobId], queryFn: () => getJob(jobId!), enabled: !!jobId })
  const {
    data: applicants,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['applicants', jobId],
    queryFn: () => listApplicants(jobId!),
    enabled: !!jobId,
  })

  const statusMutation = useMutation({
    mutationFn: ({ applicationId, status }: { applicationId: string; status: Application['status'] }) =>
      updateApplicantStatus(applicationId, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['applicants', jobId] }),
  })

  return (
    <PortalLayout title="Hire workers" homeTo="/employer" navItems={employerNavItems}>
      <h1 className="text-2xl font-bold text-text mb-1">Applicants</h1>
      {job && <p className="text-text-muted mb-4">{job.title}</p>}

      {isLoading && <p className="text-text-muted">Loading…</p>}
      {isError && <ErrorBanner message="Couldn't load applicants. Try refreshing the page." />}
      {statusMutation.isError && (
        <ErrorBanner message={apiErrorMessage(statusMutation.error, "Couldn't update the status. Try again.")} />
      )}
      <div className="flex flex-col gap-2 max-w-2xl">
        {applicants?.map((applicant) => (
          <Card key={applicant.id} className="flex items-center justify-between gap-4">
            <div>
              <p className="font-semibold text-text">{applicant.fullName || applicant.workerId || 'Applicant'}</p>
              <p className="text-sm text-text-muted">
                {applicant.phone ? `${applicant.phone} · ` : ''}
                {applicant.workerId ?? 'No worker ID yet'}
              </p>
              {applicant.skills.length > 0 && (
                <p className="text-sm text-text-muted">{applicant.skills.join(', ')}</p>
              )}
              {applicant.resumeUrl && (
                <a
                  href={fileHref(applicant.resumeUrl)}
                  download={applicant.resumeFileName ?? true}
                  className="text-sm font-semibold text-primary underline"
                >
                  Download resume
                </a>
              )}
              {applicant.ratingSummary && applicant.ratingSummary.count > 0 && (
                <div className="mt-2">
                  <p className="text-xs font-bold tracking-widest text-text-muted uppercase mb-1">
                    Rated by employers
                  </p>
                  <RatingSummaryView summary={applicant.ratingSummary} />
                </div>
              )}
              {applicant.workHistory && applicant.workHistory.length > 0 && (
                <div className="mt-2">
                  <p className="text-xs font-bold tracking-widest text-text-muted uppercase mb-1">
                    Work history on MGL
                  </p>
                  <WorkHistoryList entries={applicant.workHistory} />
                </div>
              )}
              {applicant.rating && (
                <RatingPanel
                  state={applicant.rating}
                  subject="this worker"
                  tagOptions={WORKER_TAGS}
                  submit={(rating) => rateWorker(applicant.id, rating)}
                  onDone={() => queryClient.invalidateQueries({ queryKey: ['applicants', jobId] })}
                />
              )}
              {!applicant.phone && (
                <p className="text-xs text-text-muted">
                  {applicant.hasResume
                    ? 'Accept this applicant to see their phone number and resume.'
                    : 'Accept this applicant to see their phone number.'}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Badge status={applicant.status} />
              {applicant.status === 'completed' ? (
                <span className="text-xs text-text-muted max-w-32">Locked. Contact MGL to change it.</span>
              ) : (
                <select
                  aria-label={`Status for ${applicant.fullName || applicant.workerId || 'applicant'}`}
                  className="h-9 px-2 rounded-md border border-border bg-background text-sm text-text"
                  value={applicant.status}
                  onChange={(e) => {
                    const status = e.target.value as Application['status']
                    if (status === 'completed' && !window.confirm(COMPLETE_CONFIRM)) return
                    statusMutation.mutate({ applicationId: applicant.id, status })
                  }}
                >
                  <option value="submitted" disabled>
                    submitted
                  </option>
                  {optionsFor(applicant.status).map((status) => (
                    <option key={status} value={status}>
                      {status === 'completed' ? 'completed (job done)' : status.replace('_', ' ')}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </Card>
        ))}
      </div>
      {applicants && applicants.length === 0 && (
        <p className="text-text-muted">No applicants yet.</p>
      )}
    </PortalLayout>
  )
}
