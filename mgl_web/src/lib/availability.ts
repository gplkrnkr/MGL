/** When a worker can start, as the API stores it (Profile.availability). Same labels as the app. */
export type Availability = 'immediately' | 'within_7_days' | 'later'

export const AVAILABILITY_OPTIONS: { value: Availability; label: string }[] = [
  { value: 'immediately', label: 'Immediately' },
  { value: 'within_7_days', label: 'Within 7 days' },
  { value: 'later', label: 'Later' },
]

export function availabilityLabel(value: string | null | undefined): string | null {
  return AVAILABILITY_OPTIONS.find((o) => o.value === value)?.label ?? null
}
