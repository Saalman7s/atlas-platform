// ا۶ (`PACK.md` §۵, row ا۶). Evaluated `@atlas/entitlements` first (`definePlanModel` /
// `resolveCapabilities`, `packages/core/entitlements/src/index.ts:1-2`) and it does not fit: that
// package resolves capabilities from a role × subscription-plan grants matrix (see the real
// shape in `apps/vakil-yar/lib/auth/plans.ts`) — barname has no subscription plan at all, just
// one carrier and two flat "built but off" demo switches with no role or plan dimension to key a
// grant on. Modeling a single fake plan and a single fake role just to call
// `resolveCapabilities()` would be the early abstraction `DECISIONS.md` §ت۳ already rules out.
//
// outcome: picked the plain fallback — `@atlas/entitlements` needs a plan dimension this app
// doesn't have. Cards 11, 15, and 19 read `FEATURES` directly.
//
// card 19: flags now read from env `BARNAME_FEATURES` (comma-separated list, e.g.
// `dispatch,excelImport`). Default is off. The dev service sets it to `dispatch,excelImport`
// (docker-compose.dev.yml), so the demo shows both pages.
//
// Card 22, bug 5: renamed to `NEXT_PUBLIC_BARNAME_FEATURES`. `config/menu.ts` imports `FEATURES`
// and is itself imported by two client components (`components/layouts/header/header.tsx`,
// `components/layouts/sidebar/sidebar-menu.tsx`) — a plain, non-`NEXT_PUBLIC_` env var is only
// ever readable server-side, so the server-rendered HTML had the real flags and the client's
// first render (where `process.env.BARNAME_FEATURES` is inlined as `undefined` at build time)
// had them all off, which is exactly what React's hydration mismatch check is for. Picked this
// over passing flags down from a server layout: `FEATURES` is read directly in 5+ files already
// (two API routes, two pages, this menu) — threading a prop through all of them for one env var
// is more surface to keep in sync than renaming the single source once. `NEXT_PUBLIC_` vars are
// safe to expose: these are "built but off" demo switches, not secrets.
export interface BarnameFeatureFlags {
  dispatch: boolean
  excelImport: boolean
}

function parseFeatureFlags(): BarnameFeatureFlags {
  const raw = process.env.NEXT_PUBLIC_BARNAME_FEATURES ?? ''
  const enabled = raw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
  return {
    dispatch: enabled.includes('dispatch'),
    excelImport: enabled.includes('excelimport'),
  }
}

export const FEATURES: BarnameFeatureFlags = parseFeatureFlags()
