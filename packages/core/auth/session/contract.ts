// Shared vocabulary for the landing-page session indicator pattern (see
// docs/etebar/tasks/landing-session/PACK.md §۳ و §۷). Server-safe: no 'use client',
// no DOM access — this file is imported by both the server barrel (`./index.ts`)
// and the client barrel (`./client.ts`).

/** Name of the non-httpOnly cookie that only ever carries the value `'1'` — never any
 * personal data. Set/cleared client-side by `markSessionIndicator`/`clearSessionIndicator`. */
export const SESSION_INDICATOR_COOKIE = 'atlas_signed_in'

/** Attribute set on `document.documentElement` once the cookie is observed, so CSS can
 * decide which slot (`[data-atlas-session-slot]`) is visible before hydration. */
export const SESSION_INDICATOR_ATTR = 'data-atlas-session'

/** Value `SESSION_INDICATOR_ATTR` is set to when a session cookie is present. */
export const SESSION_INDICATOR_ON = 'in'

/**
 * Envelope returned by an app's session-area endpoint (e.g. `GET /api/session/landing`).
 * `data`/`displayName` only ever appear when `signedIn` is `true` — no personal
 * information should ever be present when `signedIn` is `false`.
 */
export type SessionAreaEnvelope<T> =
  | { signedIn: false }
  | { signedIn: true; displayName: string; data: T }

/**
 * Lifecycle of a `useSessionArea`/`<SessionArea>` island:
 * - `'pending'` — identical initial value on server and client (never derived from the
 *   cookie, which only exists on the client — deriving it would be a hydration mismatch).
 * - `'guest'` — no session cookie, or the endpoint said `signedIn: false` / errored.
 * - `'ready'` — endpoint confirmed a session; `data`/`displayName` are populated.
 */
export type SessionAreaStatus = 'guest' | 'pending' | 'ready'
