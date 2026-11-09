// ا۶ (`PACK.md` §۵, row ا۶). Evaluated `@atlas/entitlements` first (`definePlanModel` /
// `resolveCapabilities`, `packages/core/entitlements/src/index.ts:1-2`) and it does not fit: that
// package resolves capabilities from a role × subscription-plan grants matrix (see the real
// shape in `apps/vakil-yar/lib/auth/plans.ts`) — barname has no subscription plan at all, just
// one carrier and two flat "built but off" demo switches with no role or plan dimension to key a
// grant on. Modeling a single fake plan and a single fake role just to call
// `resolveCapabilities()` would be the early abstraction `DECISIONS.md` §ت۳ already rules out.
//
// outcome: picked the plain fallback — `@atlas/entitlements` needs a plan dimension this app
// doesn't have. Cards 11 and 15 read `FEATURES` directly.
export interface BarnameFeatureFlags {
  dispatch: boolean
  excelImport: boolean
}

export const FEATURES: BarnameFeatureFlags = {
  dispatch: false,
  excelImport: false,
}
