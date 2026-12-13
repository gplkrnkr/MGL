const KEY = 'mgl-stale-chunk-reload'
// A second failure this soon after reloading means the file really is missing: show the error.
const MIN_INTERVAL_MS = 10_000

/**
 * Reloads the page once when a page's code fails to load after a deploy.
 *
 * Sign-in, the portals and the demos are separate files whose names change with every release,
 * and each deploy replaces the old release. A tab opened before a deploy still asks for the old
 * names, gets a 404, and would show "Something went wrong". Reloading fetches the new index.html
 * with the new names. Vite fires vite:preloadError for exactly this case.
 */
export function reloadOnStaleChunks(
  win: Window = window,
  reload: () => void = () => win.location.reload(),
): void {
  win.addEventListener('vite:preloadError', (event) => {
    const last = Number(win.sessionStorage.getItem(KEY) ?? 0)
    if (Date.now() - last < MIN_INTERVAL_MS) return
    win.sessionStorage.setItem(KEY, String(Date.now()))
    event.preventDefault()
    reload()
  })
}
