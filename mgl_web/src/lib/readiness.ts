import type { ReadinessItem } from '../api/types'

// Same weighting as the server (app/readiness.py), so the score moves as boxes are ticked.
// The saved score always comes from the server.
export function readinessScore(items: ReadinessItem[], done: Set<string>): number {
  const weight = (item: ReadinessItem) => (item.required ? 2 : 1)
  const total = items.reduce((sum, item) => sum + weight(item), 0)
  if (total === 0) return 0
  const have = items.filter((item) => done.has(item.key)).reduce((sum, item) => sum + weight(item), 0)
  return Math.floor((have * 100) / total)
}
