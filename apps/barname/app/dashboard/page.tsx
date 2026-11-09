// New — `/dashboard` had no page at all, which made it a ۴۰۴. That matters more than it looks:
// `app/dashboard/issue/page.tsx:34`, `distribution/_lib/distribution-access.ts` and
// `reports/_lib/report-access.ts` all `redirect('/dashboard')` as their "you do not belong on
// this page" target, so until this file existed every one of those guards ended on a ۴۰۴.
//
// This page renders nothing; it is the role→home switch of §ت۹ (`./overview/_lib/role-home.ts`).
//
// 🔴 The session carries no `branchId` (`lib/auth.ts`, card ۵, puts only
// `id/name/phone/role/organizationId` on it), so it is read fresh from `db.user` — and it has to
// be read *here*, before redirecting: `/dashboard/issue` and `/dashboard/distribution` both bounce
// a branchless user back to `/dashboard`, so sending such a user to its role home would close a
// redirect loop and the browser would end on `ERR_TOO_MANY_REDIRECTS`. `roleHome()` falls back to
// `/dashboard/overview`, which has no branch precondition and says so in plain Persian.
import { redirect } from 'next/navigation'
import { currentUser } from '@atlas/auth'
import type { Role } from '@prisma/barname-client'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { ROLE_HOME_NEEDS_BRANCH, roleHome } from './overview/_lib/role-home'

export default async function DashboardIndexPage() {
  const sessionUser = await currentUser(authOptions)
  if (!sessionUser) redirect('/login')

  // `sessionUser.role` is typed `AtlasRole` by `@atlas/auth` — a vocabulary holding none of this
  // app's four roles, so a direct `=== 'ISSUER'` is a TS2367 error. Cast once.
  const role = sessionUser.role as unknown as Role

  // An unknown role value (a user seeded before a role was renamed, say) must still land
  // somewhere: `roleHome` defaults to the overview, and the branch lookup is skipped entirely
  // for the two roles that do not depend on one.
  let hasBranch = true
  if (ROLE_HOME_NEEDS_BRANCH[role]) {
    const me = await db.user.findUnique({ where: { id: sessionUser.id }, select: { branchId: true } })
    hasBranch = !!me?.branchId
  }

  // `roleHome` itself falls back to `OVERVIEW_PATH` for a role outside the four — no `??` needed
  // at the call site, so there is only one place that decides the fallback.
  redirect(roleHome(role, hasBranch))
}
