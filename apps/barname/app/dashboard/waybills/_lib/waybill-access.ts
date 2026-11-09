// New (ت۹ role→page map, enforced server-side). Every entry point under
// `app/dashboard/waybills/**` — the list, the detail page and the two file routes — resolves the
// viewer here, so the ISSUER city boundary and the CITY_AGENT exclusion exist in exactly one
// place instead of once per file.
import { redirect } from 'next/navigation'
import { currentUser } from '@atlas/auth'
import type { Prisma, Role } from '@prisma/barname-client'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { can } from '@/lib/server/rbac'
import { getCarrierId, scoped } from '@/lib/server/tenant'

export interface WaybillViewer {
  userId: string
  role: Role
  carrierId: string
  /**
   * `null` = all cities. A string = only waybills whose **origin** branch sits in that city
   * (§ت۹: «متصدی صدور … بارنامه‌ی شهرهای دیگر را نمی‌بیند»).
   */
  restrictToCityId: string | null
}

export type WaybillViewerResult = { viewer: WaybillViewer } | { denied: 401 | 403 }

/**
 * Non-throwing resolution, for route handlers that must answer with a status code.
 *
 * `user.role` comes back typed `AtlasRole` (`packages/core/auth/lib/types.ts:1-7`), a vocabulary
 * that contains none of this app's roles — comparing it to `'HQ_EXPERT'` is a TS2367 error. The
 * single cast to this app's `Role` lives here and nowhere else.
 */
export async function resolveWaybillViewer(): Promise<WaybillViewerResult> {
  const user = await currentUser(authOptions)
  if (!user?.organizationId) return { denied: 401 }

  const role = user.role as unknown as Role
  const carrierId = getCarrierId({ carrierId: user.organizationId })

  // §ت۹: the destination-city agent has no entry to this page at all — their surface is
  // `/dashboard/distribution` (card 9). The sidebar already omits it (`config/menu.ts:33`);
  // this is the server-side half of the same rule, so a typed URL is refused too.
  if (role === 'CITY_AGENT') return { denied: 403 }

  if (can(role, 'waybill:view-other-cities')) {
    return { viewer: { userId: user.id, role, carrierId, restrictToCityId: null } }
  }

  const row = await db.user.findUnique({
    where: { id: user.id },
    select: { branch: { select: { cityId: true } } },
  })
  // An ISSUER with no branch gets `''`, which matches no city: no rows, rather than every row.
  return {
    viewer: { userId: user.id, role, carrierId, restrictToCityId: row?.branch?.cityId ?? '' },
  }
}

/** Page-side wrapper: unauthenticated → `/login`, `CITY_AGENT` → its own page. */
export async function requireWaybillViewer(): Promise<WaybillViewer> {
  const result = await resolveWaybillViewer()
  if ('viewer' in result) return result.viewer
  redirect(result.denied === 401 ? '/login' : '/dashboard/distribution')
}

/**
 * `where` for a single waybill, carrier-scoped (ت۱) and city-scoped. Used instead of
 * `findUnique({ where: { id } })` on purpose: a waybill outside the viewer's city must be a 404,
 * and that has to be decided by the query, not after the row is already in hand.
 */
export function waybillScope(viewer: WaybillViewer, id: string): Prisma.WaybillWhereInput {
  return scoped<Prisma.WaybillWhereInput>(viewer.carrierId, {
    id,
    ...(viewer.restrictToCityId !== null
      ? { originBranch: { cityId: viewer.restrictToCityId } }
      : {}),
  })
}
