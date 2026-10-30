'use client'

import { SESSION_INDICATOR_ATTR, SESSION_INDICATOR_COOKIE, SESSION_INDICATOR_ON } from './contract'

/** 30 days — matches the JWT session lifetime in `packages/core/auth/lib/auth.ts:106`. */
const DEFAULT_MAX_AGE_SECONDS = 2592000

/** Reads the raw cookie only — never derive render state from this on the server (it
 * doesn't exist there); it exists so `useSessionArea`'s effect can decide to fetch. */
export function hasSessionIndicator(): boolean {
  if (typeof document === 'undefined') return false
  return document.cookie.indexOf(`${SESSION_INDICATOR_COOKIE}=1`) > -1
}

/**
 * Sets the non-httpOnly session-indicator cookie (value is always `'1'`, never any
 * personal data) and mirrors it onto `document.documentElement` immediately, so CSS
 * reflects the new state without waiting for a reload's boot script.
 */
export function markSessionIndicator(maxAgeSeconds: number = DEFAULT_MAX_AGE_SECONDS): void {
  if (typeof document === 'undefined') return
  const secure = typeof location !== 'undefined' && location.protocol === 'https:' ? '; secure' : ''
  document.cookie = `${SESSION_INDICATOR_COOKIE}=1; path=/; max-age=${maxAgeSeconds}; samesite=lax${secure}`
  document.documentElement.setAttribute(SESSION_INDICATOR_ATTR, SESSION_INDICATOR_ON)
}

/** Clears the cookie (via `max-age=0`) and removes the DOM attribute — call on sign-out
 * or when an endpoint reports the session is gone (expired/stale cookie). */
export function clearSessionIndicator(): void {
  if (typeof document === 'undefined') return
  const secure = typeof location !== 'undefined' && location.protocol === 'https:' ? '; secure' : ''
  document.cookie = `${SESSION_INDICATOR_COOKIE}=; path=/; max-age=0; samesite=lax${secure}`
  document.documentElement.removeAttribute(SESSION_INDICATOR_ATTR)
}
