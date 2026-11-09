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
export interface BarnameFeatureFlags {
  dispatch: boolean
  excelImport: boolean
}

function parseFeatureFlags(): BarnameFeatureFlags {
  const raw = process.env.BARNAME_FEATURES ?? ''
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
