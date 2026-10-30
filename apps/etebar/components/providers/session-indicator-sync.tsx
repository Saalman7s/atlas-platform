'use client'

// Why client-side: next-auth's `events.signIn` has no access to the response in
// next-auth@4, so the non-httpOnly indicator cookie must be set from the browser.
// Why here and not a new SessionProvider: next-auth/react already fires one
// GET /api/auth/session on mount (next-auth/react/index.js:436); this component
// piggybacks on that existing subscription via useSession() — no extra request.

import { useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { markSessionIndicator, clearSessionIndicator } from '@atlas/auth/session/client'

/**
 * Keeps the `atlas_signed_in` cookie and `data-atlas-session` DOM attribute in sync
 * with the current NextAuth session status. Must be rendered inside `AuthSessionProvider`
 * (i.e. inside `<SessionProvider>`) so that `useSession()` has a context to read from.
 */
export function SessionIndicatorSync(): null {
  const { status } = useSession()

  useEffect(() => {
    if (status === 'authenticated') {
      markSessionIndicator()
    } else if (status === 'unauthenticated') {
      clearSessionIndicator()
    }
    // 'loading' — do nothing; wait for resolution
  }, [status])

  return null
}
