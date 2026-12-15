import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { dismissInvite, listMyInvites } from '../api/client'
import { Button } from './ui/Button'
import { Card } from './ui/Card'

/** Invites from employers the worker finished jobs for. Hidden when there are none. */
export function InvitesCard() {
  const queryClient = useQueryClient()
  const { data: invites } = useQuery({ queryKey: ['my-invites'], queryFn: listMyInvites, retry: false })
  const dismiss = useMutation({
    mutationFn: dismissInvite,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['my-invites'] }),
  })

  if (!invites || invites.length === 0) return null

  return (
    <Card className="mb-4 border-accent flex flex-col gap-3">
      <h2 className="text-lg font-bold text-text">Invitations from employers you've worked for</h2>
      <ul className="flex flex-col gap-3">
        {invites.map((invite) => (
          <li key={invite.id} className="flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-text">{invite.job.title}</p>
              <p className="text-sm text-text-muted">
                {[invite.job.employerName, invite.job.location].filter(Boolean).join(' · ')}
              </p>
            </div>
            <div className="flex gap-2 shrink-0">
              <Link to={`/jobs/${invite.job.id}`}>
                <Button className="w-fit">View job</Button>
              </Link>
              <Button
                variant="secondary"
                className="w-fit"
                disabled={dismiss.isPending}
                onClick={() => dismiss.mutate(invite.id)}
                aria-label={`Dismiss invitation for ${invite.job.title}`}
              >
                Dismiss
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  )
}
