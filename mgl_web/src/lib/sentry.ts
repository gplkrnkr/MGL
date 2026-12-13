import * as Sentry from '@sentry/react'

const dsn = import.meta.env.VITE_SENTRY_DSN as string | undefined

export function initSentry(): void {
  if (!dsn) return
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
}

// Safe to call even when Sentry was never initialized (no DSN set) -- it's a
// silent no-op in that case, same optional/no-op pattern as the backend's
// SENTRY_DSN handling.
export const reportError = Sentry.captureException
