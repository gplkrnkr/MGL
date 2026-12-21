import { afterEach, describe, expect, it, vi } from 'vitest'
import { reloadOnStaleChunks } from './staleChunks'

function preloadError() {
  const event = new Event('vite:preloadError', { cancelable: true })
  window.dispatchEvent(event)
  return event
}

afterEach(() => {
  vi.useRealTimers()
  sessionStorage.clear()
})

describe('reloadOnStaleChunks', () => {
  it('reloads once, then lets a repeat failure through instead of looping', () => {
    vi.useFakeTimers()
    const reload = vi.fn()
    const target = new EventTarget() as unknown as Window
    Object.assign(target, { sessionStorage })
    reloadOnStaleChunks(target, reload)
    const fire = () => {
      const event = new Event('vite:preloadError', { cancelable: true })
      target.dispatchEvent(event)
      return event
    }

    expect(fire().defaultPrevented).toBe(true)
    expect(reload).toHaveBeenCalledTimes(1)

    // Same session, straight after the reload: the file really is missing.
    expect(fire().defaultPrevented).toBe(false)
    expect(reload).toHaveBeenCalledTimes(1)

    // A later deploy can reload again.
    vi.advanceTimersByTime(60_000)
    fire()
    expect(reload).toHaveBeenCalledTimes(2)
  })

  it('does nothing until installed', () => {
    expect(preloadError().defaultPrevented).toBe(false)
  })
})
