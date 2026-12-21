import { useMutation } from '@tanstack/react-query'
import { apiErrorMessage, updateMyProfile } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { Card } from './ui/Card'
import { ErrorBanner } from './ui/ErrorBanner'

/** "Let employers find me": opt in to employer worker search. Off until the worker turns it on. */
export function DiscoverableCard() {
  const { profile, refresh } = useAuth()
  const mutation = useMutation({
    mutationFn: (discoverable: boolean) => updateMyProfile({ discoverable }),
    onSuccess: () => refresh(),
  })

  if (!profile) return null
  const on = Boolean(profile.discoverable)

  return (
    <Card className="max-w-md flex flex-col gap-3 mt-4">
      <h2 className="text-lg font-bold text-text">Let employers find me</h2>
      <label className="flex items-start gap-3 cursor-pointer">
        <input
          type="checkbox"
          className="h-5 w-5 mt-0.5"
          checked={on}
          disabled={mutation.isPending}
          onChange={(e) => mutation.mutate(e.target.checked)}
        />
        <span className="text-sm text-text">
          Show my name, skills, town, start date and MGL ID to employers searching for workers. Your phone
          number stays private. You can turn this off at any time.
        </span>
      </label>
      {mutation.isError && (
        <ErrorBanner message={apiErrorMessage(mutation.error, "Couldn't save this setting. Try again.")} />
      )}
    </Card>
  )
}
