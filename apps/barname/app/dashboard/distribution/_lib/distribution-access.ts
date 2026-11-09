// New (ت۹ CITY_AGENT boundary — the strictest in this app: own branch only, read-only list, no
// amount/field edits). Mirrors `app/dashboard/waybills/_lib/waybill-access.ts`'s shape — the
// session carries no `branchId` (card 7's `api/waybills/route.ts` has the same fresh
// `db.user.findUnique` lookup, for the same reason) — but is kept local to this card's own
// paths: `waybills/_lib` belongs to card 8, running concurrently in the same wave, and is not an
// import target for this card.
import { redirect } from 'next/navigation'
import { currentUser } from '@atlas/auth'
import type { Role } from '@prisma/barname-client'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { getCarrierId } from '@/lib/server/tenant'

export interface DistributionViewer {
  userId: string
  /** `sessionUser.email ?? sessionUser.phone ?? ''` — whichever identity the account carries,
   * for `logActivity`'s `userEmail` column (card 7's `api/waybills/route.ts` has the same). */
  userIdentity: string
  carrierId: string
  branchId: string
}

export type DistributionViewerDenial = 401 | 403 | 'NO_BRANCH'
export type DistributionViewerResult = { viewer: DistributionViewer } | { denied: DistributionViewerDenial }

/** `sessionUser.role` is typed `AtlasRole` by `@atlas/auth`; the runtime value is always one of
 * this app's four roles. Cast once here, never compare `=== 'CITY_AGENT'` directly (TS2367). */
function roleOf(sessionUser: { role: unknown }): Role {
  return sessionUser.role as unknown as Role
}

/**
 * Non-throwing resolution for the two API routes — they must answer with a status code, never
 * redirect. §ت۹: only `CITY_AGENT` has this page/these actions at all; every other role is a 403
 * even with a well-formed request.
 */
export async function resolveDistributionViewer(): Promise<DistributionViewerResult> {
  const sessionUser = await currentUser(authOptions)
  if (!sessionUser) return { denied: 401 }

  const role = roleOf(sessionUser)
  if (role !== 'CITY_AGENT') return { denied: 403 }

  const carrierId = getCarrierId({ carrierId: sessionUser.organizationId })

  const me = await db.user.findUnique({ where: { id: sessionUser.id }, select: { branchId: true } })
  if (!me?.branchId) return { denied: 'NO_BRANCH' }

  return {
    viewer: {
      userId: sessionUser.id,
      userIdentity: sessionUser.email ?? sessionUser.phone ?? '',
      carrierId,
      branchId: me.branchId,
    },
  }
}

/** Page-side wrapper: unauthenticated → `/login`; wrong role or no branch → `/dashboard` (there
 * is nothing this page can show either way, and `/dashboard` resolves to each role's own home). */
export async function requireDistributionViewer(): Promise<DistributionViewer> {
  const result = await resolveDistributionViewer()
  if ('viewer' in result) return result.viewer
  redirect(result.denied === 401 ? '/login' : '/dashboard')
}
