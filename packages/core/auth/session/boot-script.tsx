// Server-renderable (no 'use client', no hooks) — this script runs before hydration,
// so it must be embeddable directly from a Server Component. Same pattern as
// `next-themes` (consumed in `packages/core/ui/providers/theme-provider.tsx`): a tiny
// inline script reads a client-only signal and sets a DOM attribute before paint, so
// CSS alone can pick the right slot without a flash of the wrong one.
import { SESSION_INDICATOR_ATTR, SESSION_INDICATOR_COOKIE, SESSION_INDICATOR_ON } from './contract'

/**
 * Minimal, defensive inline script: if the session-indicator cookie is present, set the
 * indicator attribute on `<html>` before paint. Built from the shared constants (never
 * hardcoded) so `contract.ts` stays the single source of truth for these strings.
 */
export const SESSION_INDICATOR_BOOT_JS = `try{if(document.cookie.indexOf('${SESSION_INDICATOR_COOKIE}=1')>-1)document.documentElement.setAttribute('${SESSION_INDICATOR_ATTR}','${SESSION_INDICATOR_ON}')}catch(e){}`

/** Renders the boot script. Place once, as early as possible (e.g. in a layout's `<head>`). */
export function SessionIndicatorScript() {
  return <script dangerouslySetInnerHTML={{ __html: SESSION_INDICATOR_BOOT_JS }} />
}
