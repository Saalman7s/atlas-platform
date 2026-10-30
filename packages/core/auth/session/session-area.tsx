'use client'

import { useEffect, useState, type ReactNode } from 'react'
import type { SessionAreaEnvelope, SessionAreaStatus } from './contract'
import { clearSessionIndicator, hasSessionIndicator } from './cookie'

// Module-scope dedupe: every island on a page (e.g. desktop header + mobile header +
// hero — three instances, see PACK.md §۴) shares the same in-flight request and the
// same resolved result for a given endpoint, so a page with N islands issues exactly
// one network request, not N. See docs/etebar/tasks/landing-session/PACK.md §۴.
const inFlightRequests = new Map<string, Promise<SessionAreaEnvelope<unknown> | null>>()
const cachedResults = new Map<string, SessionAreaEnvelope<unknown> | null>()

/**
 * Fetches the envelope for `endpoint`, deduped across concurrent/later callers.
 * Resolves to `null` when the server says there is no session (`res.ok === false`,
 * i.e. a 401, or `signedIn === false`) — the caller clears the stale cookie in that
 * case. Rejects (throws) on a network/parse error — the caller must NOT clear the
 * cookie then, since we don't know whether the session is actually gone.
 */
async function fetchSessionArea<T>(endpoint: string): Promise<SessionAreaEnvelope<T> | null> {
  if (cachedResults.has(endpoint)) {
    return cachedResults.get(endpoint) as SessionAreaEnvelope<T> | null
  }

  let pending = inFlightRequests.get(endpoint) as Promise<SessionAreaEnvelope<T> | null> | undefined
  if (!pending) {
    pending = (async () => {
      try {
        const res = await fetch(endpoint, { cache: 'no-store', credentials: 'same-origin' })
        if (!res.ok) return null
        const envelope = (await res.json()) as SessionAreaEnvelope<T>
        return envelope.signedIn === false ? null : envelope
      } finally {
        // Cleanup lives inside this async function's own `finally`, not chained onto
        // the returned promise externally — chaining `.finally` on `pending` itself
        // would create a second derived promise that can trigger an "unhandled
        // rejection" warning independently of whatever awaits `pending`.
        inFlightRequests.delete(endpoint)
      }
    })()
    inFlightRequests.set(endpoint, pending as Promise<SessionAreaEnvelope<unknown> | null>)
  }

  const result = await pending
  cachedResults.set(endpoint, result as SessionAreaEnvelope<unknown> | null)
  return result
}

export interface UseSessionAreaResult<T> {
  status: SessionAreaStatus
  data: T | null
  displayName: string | null
}

/**
 * Client-only hook backing a session-aware island. Initial state is `'pending'` on
 * both server and client render (never derived from the cookie) to avoid a hydration
 * mismatch; the effect below only ever runs client-side.
 */
export function useSessionArea<T>(endpoint: string): UseSessionAreaResult<T> {
  const [status, setStatus] = useState<SessionAreaStatus>('pending')
  const [data, setData] = useState<T | null>(null)
  const [displayName, setDisplayName] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    if (!hasSessionIndicator()) {
      // No cookie ⇒ guest, and deliberately no fetch at all.
      setStatus('guest')
      return
    }

    fetchSessionArea<T>(endpoint)
      .then((envelope) => {
        if (cancelled) return
        if (envelope && envelope.signedIn === true) {
          setDisplayName(envelope.displayName)
          setData(envelope.data)
          setStatus('ready')
          return
        }
        // envelope === null: server said no session (401 / signedIn: false) — the
        // cookie is stale, clear it.
        clearSessionIndicator()
        setStatus('guest')
      })
      .catch(() => {
        // Network/parse error — unknown whether the session is actually gone, so the
        // cookie is left alone; just fall back to the guest rendering for this view.
        if (!cancelled) setStatus('guest')
      })

    return () => {
      cancelled = true
    }
  }, [endpoint])

  return { status, data, displayName }
}

export interface SessionAreaProps<T> {
  endpoint: string
  guest: ReactNode
  pending: ReactNode
  children: (props: { displayName: string; data: T }) => ReactNode
  guestClassName?: string
  sessionClassName?: string
}

/**
 * Renders two sibling slots — `data-atlas-session-slot="guest"` and `="session"` — and
 * nothing else. Which one is visible is entirely a CSS concern of the consuming app
 * (PACK.md §۴: no Tailwind display utility on the slots themselves); this component
 * never decides visibility itself.
 */
export function SessionArea<T>({
  endpoint,
  guest,
  pending,
  children,
  guestClassName,
  sessionClassName,
}: SessionAreaProps<T>) {
  const { status, data, displayName } = useSessionArea<T>(endpoint)

  return (
    <>
      <div data-atlas-session-slot="guest" className={guestClassName}>
        {guest}
      </div>
      <div data-atlas-session-slot="session" className={sessionClassName}>
        {status === 'ready' && data !== null && displayName !== null
          ? children({ displayName, data })
          : status === 'pending'
            ? pending
            : null}
      </div>
    </>
  )
}
