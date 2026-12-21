import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { listJobs, listMyApplications, rateEmployer } from '../../api/client'
import { PortalLayout } from '../../components/PortalLayout'
import { RatingPanel } from '../../components/ratings/RatingPanel'
import { Badge } from '../../components/ui/Badge'
import { Card } from '../../components/ui/Card'
import { ErrorBanner } from '../../components/ui/ErrorBanner'
import { EMPLOYER_TAGS } from '../../lib/ratings'
import { workerNavItems } from './nav'

export function MyApplications() {
  const queryClient = useQueryClient()
  const {
    data: applications,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['applications'],
    queryFn: listMyApplications,
  })
  const { data: jobs } = useQuery({ queryKey: ['jobs'], queryFn: listJobs })

  const jobTitle = (jobId: string) => jobs?.find((j) => j.id === jobId)?.title ?? 'Job'

  return (
    <PortalLayout title="Find work" homeTo="/jobs" navItems={workerNavItems}>
      <h1 className="text-2xl font-bold text-text mb-4">My applications</h1>
      {isLoading && <p className="text-text-muted">Loading…</p>}
      {isError && <ErrorBanner message="Couldn't load your applications. Try refreshing the page." />}
      <div className="flex flex-col gap-2 max-w-2xl">
        {applications?.map((app) => (
          <Card key={app.id} className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-4">
              <div>
                <Link to={`/jobs/${app.jobId}`} className="font-semibold text-text hover:text-primary">
                  {jobTitle(app.jobId)}
                </Link>
                <p className="text-sm text-text-muted">
                  Applied {new Date(app.appliedAt).toLocaleDateString()} · {app.applicationId}
                </p>
                {app.status === 'completed' && app.completedAt && (
                  <p className="text-sm text-success">
                    Completed {new Date(app.completedAt).toLocaleDateString()}: added to your work history
                  </p>
                )}
              </div>
              <Badge status={app.status} />
            </div>
            {app.rating && (
              <RatingPanel
                state={app.rating}
                subject="the employer"
                tagOptions={EMPLOYER_TAGS}
                submit={(rating) => rateEmployer(app.id, rating)}
                onDone={() => queryClient.invalidateQueries({ queryKey: ['applications'] })}
              />
            )}
          </Card>
        ))}
      </div>
      {applications && applications.length === 0 && (
        <p className="text-text-muted">You haven't applied to any jobs yet.</p>
      )}
    </PortalLayout>
  )
}
