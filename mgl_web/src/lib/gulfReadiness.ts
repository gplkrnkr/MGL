import type { GulfReadinessItem } from '../api/types'

// Same weighting as the server (app/gulf_readiness.py), so the score moves as boxes are ticked.
// The saved score always comes from the server.
export function readinessScore(items: GulfReadinessItem[], done: Set<string>): number {
  const weight = (item: GulfReadinessItem) => (item.required ? 2 : 1)
  const total = items.reduce((sum, item) => sum + weight(item), 0)
  if (total === 0) return 0
  const have = items.filter((item) => done.has(item.key)).reduce((sum, item) => sum + weight(item), 0)
  return Math.floor((have * 100) / total)
}
