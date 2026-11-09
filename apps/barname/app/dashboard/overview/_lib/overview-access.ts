// New (§ت۹ role scoping, decided in the **query** and not by hiding cards after the fact).
// Shaped after `app/dashboard/waybills/_lib/waybill-access.ts` and
// `app/dashboard/distribution/_lib/distribution-access.ts` (cards ۸/۹) — same two-function shape
// (non-throwing resolve + page-side require), same single `Role` cast, same fresh `db.user`
// lookup for `branchId`.
//
// 🔴 The session carries no `branchId`: `lib/auth.ts` (card 5) puts only
// `id/name/phone/role/organizationId` on it, so `branchId` is read fresh from `db.user` by id —
// the same lookup `issue/page.tsx:31` and `api/waybills/route.ts` already repeat for the same
// reason. Reading it off the session instead would silently give every branch-bound role the
// carrier-wide numbers.
//
// 🔴 Unlike the sibling access helpers this one **never redirects a signed-in user away**. It is
// the fallback target of their own `redirect('/dashboard')`, so a redirect out of here would
// close a loop (see `_lib/role-home.ts`).
import { redirect } from 'next/navigation'
import { currentUser } from '@atlas/auth'
import type { Role } from '@prisma/barname-client'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { getCarrierId } from '@/lib/server/tenant'

/**
 * Which rows this viewer's numbers are computed from — the scope is applied inside every
 * `where`, so an `ISSUER` does not see a carrier-wide number that was merely hidden from view.
 *
 * - `CARRIER` — `SYSTEM_ADMIN`/`HQ_EXPERT`: the whole carrier (§ت۹ «همه‌ی گزارش‌ها»).
 * - `ORIGIN_BRANCH` — `ISSUER`: only waybills **its own branch issued** (`originBranchId`).
 * - `DEST_BRANCH` — `CITY_AGENT`: only waybills **bound for its own branch** (`destBranchId`),
 *   which is exactly the set `/dashboard/distribution` lists.
 */
export type OverviewScope = 'CARRIER' | 'ORIGIN_BRANCH' | 'DEST_BRANCH'

export interface OverviewViewer {
  userId: string
  name: string
  role: Role
  carrierId: string
  /** `null` ⇒ the account has no branch; the page says so instead of showing carrier totals. */
  branchId: string | null
  branchLabel: string | null
  scope: OverviewScope
}

const SCOPE_BY_ROLE: Record<Role, OverviewScope> = {
  SYSTEM_ADMIN: 'CARRIER',
  HQ_EXPERT: 'CARRIER',
  ISSUER: 'ORIGIN_BRANCH',
  CITY_AGENT: 'DEST_BRANCH',
}

/** `sessionUser.role` is typed `AtlasRole` by `@atlas/auth` — a vocabulary holding none of this
 * app's four roles, so `=== 'ISSUER'` is a TS2367 error. Cast once, here. */
function roleOf(sessionUser: { role: unknown }): Role {
  return sessionUser.role as unknown as Role
}

export async function requireOverviewViewer(): Promise<OverviewViewer> {
  const sessionUser = await currentUser(authOptions)
  if (!sessionUser) redirect('/login')

  const role = roleOf(sessionUser)
  const carrierId = getCarrierId({ carrierId: sessionUser.organizationId })

  const me = await db.user.findUnique({
    where: { id: sessionUser.id },
    select: { branchId: true, branch: { select: { name: true, city: { select: { name: true } } } } },
  })

  return {
    userId: sessionUser.id,
    name: sessionUser.name ?? '',
    role,
    carrierId,
    branchId: me?.branchId ?? null,
    branchLabel: me?.branch ? `${me.branch.name} — ${me.branch.city.name}` : null,
    scope: SCOPE_BY_ROLE[role] ?? 'CARRIER',
  }
}

/** §ت۹: reports are `SYSTEM_ADMIN`/`HQ_EXPERT` only (`reports/_lib/report-access.ts`), so a KPI
 * card must not link an `ISSUER` to `/dashboard/reports/monthly` — that page would bounce it
 * straight back here. */
export function canSeeReports(role: Role): boolean {
  return role === 'SYSTEM_ADMIN' || role === 'HQ_EXPERT'
}

/** §ت۹: `CITY_AGENT` is a 403 on `/dashboard/waybills` (`waybill-access.ts`), so its cards link
 * to `/dashboard/distribution` instead of to the waybill list. */
export function canSeeWaybillList(role: Role): boolean {
  return role !== 'CITY_AGENT'
}
