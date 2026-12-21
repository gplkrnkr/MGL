/** Rating tags: the API stores the keys, these are the labels. Keep in step with mgl_backend schemas. */

/** Tags an employer can give a worker. */
export const WORKER_TAGS: Record<string, string> = {
  on_time: 'On time',
  skilled_work: 'Skilled work',
  hard_working: 'Hard working',
  safe_careful: 'Safe and careful',
  team_player: 'Works well with others',
  would_hire_again: 'Would hire again',
}

/** Tags a worker can give an employer. */
export const EMPLOYER_TAGS: Record<string, string> = {
  paid_on_time: 'Paid on time',
  paid_as_promised: 'Paid as promised',
  safe_site: 'Safe workplace',
  respectful: 'Respectful',
  clear_instructions: 'Clear instructions',
  would_work_again: 'Would work here again',
}

export const tagLabel = (tag: string) => WORKER_TAGS[tag] ?? EMPLOYER_TAGS[tag] ?? tag.replace(/_/g, ' ')
