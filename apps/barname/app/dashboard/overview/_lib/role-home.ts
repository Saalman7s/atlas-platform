// New — the single source of "where does this role land after login", read by both
// `app/dashboard/page.tsx` (the redirect) and this card's own page (the "your home" link).
//
// §ت۹'s role→page map, as code. Kept in this card's `_lib` and not in `config/menu.ts` because
// the menu answers a different question (what may this role *reach*) from this one (where does
// it *start*): `HQ_EXPERT` may reach six pages and starts on the dashboard, `CITY_AGENT` may
// reach one and starts there.
import type { Role } from '@prisma/barname-client'

export const ROLE_HOME: Record<Role, string> = {
  SYSTEM_ADMIN: '/dashboard/overview',
  HQ_EXPERT: '/dashboard/overview',
  ISSUER: '/dashboard/issue',
  CITY_AGENT: '/dashboard/distribution',
}

/**
 * 🔴 Both `/dashboard/issue` and `/dashboard/distribution` `redirect('/dashboard')` when the
 * signed-in user has no `branchId` (`issue/page.tsx:34`, `distribution/_lib/distribution-access.ts`'s
 * `requireDistributionViewer`). If `/dashboard` sent such a user straight back to its role home,
 * the two would bounce off each other until the browser gives up with
 * `ERR_TOO_MANY_REDIRECTS` — a login that lands on a dead browser tab, for a demo account that
 * someone created without picking a branch.
 *
 * So the role home of the two branch-bound roles is only used when the branch actually exists;
 * otherwise everyone falls back to `/dashboard/overview`, which has no branch precondition and
 * says in plain Persian that the account has no branch yet.
 */
export const ROLE_HOME_NEEDS_BRANCH: Record<Role, boolean> = {
  SYSTEM_ADMIN: false,
  HQ_EXPERT: false,
  ISSUER: true,
  CITY_AGENT: true,
}

export const OVERVIEW_PATH = '/dashboard/overview'

export function roleHome(role: Role, hasBranch: boolean): string {
  if (ROLE_HOME_NEEDS_BRANCH[role] && !hasBranch) return OVERVIEW_PATH
  return ROLE_HOME[role] ?? OVERVIEW_PATH
}
