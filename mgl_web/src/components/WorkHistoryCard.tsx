import { useQuery } from '@tanstack/react-query'
import { getMyWorkerRating, getMyWorkHistory } from '../api/client'
import { RatingSummaryView } from './ratings/RatingSummaryView'
import { Card } from './ui/Card'
import { ErrorBanner } from './ui/ErrorBanner'
import { WorkHistoryList } from './WorkHistoryList'

/** The worker's own work record: jobs each employer marked completed. */
export function WorkHistoryCard() {
  const { data, isLoading, isError } = useQuery({ queryKey: ['work-history'], queryFn: getMyWorkHistory })
  const { data: rating } = useQuery({ queryKey: ['my-worker-rating'], queryFn: getMyWorkerRating })

  return (
    <Card className="max-w-md flex flex-col gap-3 mt-4">
      <h2 className="text-lg font-bold text-text">Work history</h2>
      <p className="text-sm text-text-muted">
        Jobs you finished through MGL, confirmed by the employer. Employers see this when you apply
        for their jobs.
      </p>
      <RatingSummaryView summary={rating} />
      {isLoading && <p className="text-sm text-text-muted">Loading…</p>}
      {isError && <ErrorBanner message="Couldn't load your work history. Try refreshing the page." />}
      {data && data.length === 0 && (
        <p className="text-sm text-text">
          No completed jobs yet. When an employer marks a job you did as completed, it appears here.
        </p>
      )}
      {data && data.length > 0 && <WorkHistoryList entries={data} />}
    </Card>
  )
}
