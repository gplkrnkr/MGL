const dsn = import.meta.env.VITE_SENTRY_DSN as string | undefined

// Loaded only when a DSN is set, so the SDK isn't in every visitor's first download.
let sentry: Promise<typeof import('@sentry/react')> | null = null

export function initSentry(): void {
  if (!dsn) return
  sentry = import('@sentry/react').then((Sentry) => {
    Sentry.init({
      dsn,
      environment: import.meta.env.PROD ? 'production' : 'development',
      tracesSampleRate: 0,
      // Sentry 11 collects user info, cookies and request bodies unless told otherwise. This site
      // handles phone numbers and ID documents, so keep Sentry 10's restrictive defaults (Sentry's
      // "Keeping the v10 collection defaults" setting, docs.sentry.io migration/v10-to-v11).
      dataCollection: {
        userInfo: false,
        cookies: false,
        httpHeaders: {
          request: { deny: ['forwarded', '-ip', 'remote-', 'via', '-user'] },
          response: { deny: ['forwarded', '-ip', 'remote-', 'via', '-user'] },
        },
        httpBodies: [],
        urlQueryParams: { deny: ['forwarded', '-ip', 'remote-', 'via', '-user'] },
        genAI: { inputs: false, outputs: false },
        databaseQueryData: false,
        graphQL: { document: false, variables: false },
      },
    })
    return Sentry
  })
}

// A no-op when Sentry isn't set up (no DSN), like the backend's SENTRY_DSN handling.
export function reportError(error: unknown): void {
  void sentry?.then((Sentry) => Sentry.captureException(error))
}
