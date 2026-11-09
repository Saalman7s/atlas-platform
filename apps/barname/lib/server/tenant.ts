// New (ت۱: every query is carrierId-scoped from day one, even with a single carrier).
//
// Deliberately does NOT import `apps/barname/lib/auth.ts`: that file is card 5's path, built in
// the same wave as this card with no dependency ordering between the two (`PACK.md` §۴ — both
// wave ۲, neither listed as the other's dependency), so it is not guaranteed to exist yet when
// this card's `tsc` runs. `getCarrierId` instead takes the session user the caller already has
// (every route handler fetches it once via whatever `@/lib/auth` ends up exporting) — one fewer
// session lookup per call, and this module compiles and is testable independently of card 5's
// landing order.
export interface BarnameSessionUser {
  carrierId?: string | null
}

/**
 * Extracts `carrierId` off an already-resolved session user, throwing instead of returning
 * `undefined` — a caller that forgets to check the result cannot silently query unscoped.
 */
export function getCarrierId(user: BarnameSessionUser | null | undefined): string {
  if (!user?.carrierId) {
    throw new Error('UNAUTHENTICATED')
  }
  return user.carrierId
}

/**
 * Every query helper in cards 7-13 funnels its `where` through this so `carrierId` can never be
 * forgotten (ت۱). `carrierId` is a required, explicit argument on purpose — there is no default
 * to fall back to and silently under-scope.
 */
export function scoped<T extends Record<string, unknown>>(
  carrierId: string,
  where?: T,
): T & { carrierId: string } {
  return { ...(where ?? ({} as T)), carrierId }
}
