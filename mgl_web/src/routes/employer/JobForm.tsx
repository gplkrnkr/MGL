import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { createJob, getJob, updateJob } from '../../api/client'
import { PortalLayout } from '../../components/PortalLayout'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { ErrorBanner } from '../../components/ui/ErrorBanner'
import { TextField } from '../../components/ui/TextField'
import type { Job } from '../../api/types'
import { employerNavItems } from './nav'

/** What the form edits. Numbers stay text while they're being typed. */
interface JobValues {
  title: string
  description: string
  location: string
  wageMin: string
  wageMax: string
  openings: string
  isUrgent: boolean
}

const NEW_JOB: JobValues = {
  title: '',
  description: '',
  location: '',
  wageMin: '0',
  wageMax: '0',
  openings: '1',
  isUrgent: false,
}

const fromJob = (job: Job): JobValues => ({
  title: job.title,
  description: job.description,
  location: job.location,
  wageMin: String(job.wageMin),
  wageMax: String(job.wageMax),
  openings: String(job.openings),
  isUrgent: job.isUrgent,
})

/** The key starts a fresh form when going from editing one job to another, or to a new one. */
export function JobForm() {
  const { jobId } = useParams<{ jobId: string }>()
  return <JobFormPage key={jobId ?? 'new'} jobId={jobId} />
}

function JobFormPage({ jobId }: { jobId?: string }) {
  const isEdit = !!jobId
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data: existingJob, isError: loadFailed } = useQuery({
    queryKey: ['job', jobId],
    queryFn: () => getJob(jobId!),
    enabled: isEdit,
  })

  // Only what the employer changed. Everything else follows the loaded job, which can arrive (or be
  // refreshed) after the form is on screen.
  const [edits, setEdits] = useState<Partial<JobValues>>({})
  const values: JobValues = { ...(existingJob ? fromJob(existingJob) : NEW_JOB), ...edits }
  const set = (change: Partial<JobValues>) => setEdits((current) => ({ ...current, ...change }))
  // Saving before the job has loaded would replace its other details with blanks.
  const notLoaded = isEdit && !existingJob

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        ...values,
        wageMin: Number(values.wageMin),
        wageMax: Number(values.wageMax),
        openings: Number(values.openings),
      }
      return isEdit ? updateJob(jobId!, payload) : createJob(payload)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-jobs'] })
      queryClient.invalidateQueries({ queryKey: ['job', jobId] })
      navigate('/employer')
    },
  })

  const closeMutation = useMutation({
    mutationFn: () => updateJob(jobId!, { status: 'closed' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-jobs'] })
      queryClient.invalidateQueries({ queryKey: ['job', jobId] })
      navigate('/employer')
    },
  })

  return (
    <PortalLayout title="Hire workers" homeTo="/employer" navItems={employerNavItems}>
      <h1 className="text-2xl font-bold text-text mb-4">{isEdit ? 'Edit job' : 'Post a job'}</h1>
      <Card className="max-w-lg flex flex-col gap-4">
        <TextField label="Title" value={values.title} onChange={(e) => set({ title: e.target.value })} required />
        <TextField
          label="Location"
          value={values.location}
          onChange={(e) => set({ location: e.target.value })}
        />
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-text">Description</span>
          <textarea
            className="min-h-28 px-4 py-2 rounded-lg border border-border bg-background text-text focus:outline-none focus:border-primary"
            value={values.description}
            onChange={(e) => set({ description: e.target.value })}
          />
        </label>
        <div className="grid grid-cols-3 gap-2">
          <TextField
            label="Wage min"
            type="number"
            value={values.wageMin}
            onChange={(e) => set({ wageMin: e.target.value })}
          />
          <TextField
            label="Wage max"
            type="number"
            value={values.wageMax}
            onChange={(e) => set({ wageMax: e.target.value })}
          />
          <TextField
            label="Openings"
            type="number"
            value={values.openings}
            onChange={(e) => set({ openings: e.target.value })}
          />
        </div>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={values.isUrgent} onChange={(e) => set({ isUrgent: e.target.checked })} />
          <span className="text-sm text-text">Urgent requirement</span>
        </label>
        <div className="flex gap-2">
          <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending || notLoaded || !values.title}>
            {saveMutation.isPending ? 'Saving…' : isEdit ? 'Save changes' : 'Post job'}
          </Button>
          {isEdit && existingJob?.status === 'open' && (
            <Button
              variant="secondary"
              onClick={() => closeMutation.mutate()}
              disabled={closeMutation.isPending}
            >
              {closeMutation.isPending ? 'Closing…' : 'Close job'}
            </Button>
          )}
        </div>
        {loadFailed && notLoaded && <ErrorBanner message="Couldn't load this job. Try refreshing the page." />}
        {(saveMutation.isError || closeMutation.isError) && (
          <ErrorBanner message="Couldn't save this job. Try again." />
        )}
      </Card>
    </PortalLayout>
  )
}
