// New (ت۹: reports are `SYSTEM_ADMIN` + `HQ_EXPERT` only — "ISSUER و CITY_AGENT بی ردیف
// گزارش‌ها"). Shaped after `app/dashboard/waybills/_lib/waybill-access.ts` (card 8): a
// non-throwing `resolveReportViewer` so both server pages (redirect) and the export API route
// (JSON 403) share one decision instead of re-deriving the role check twice and risking drift.
//
// `user.role` comes back typed `AtlasRole` (`packages/core/auth/lib/types.ts:1-7`), a vocabulary
// that holds none of this app's four roles — comparing it to `'HQ_EXPERT'` directly is a TS2367
// error. The single cast to this app's `Role` lives here, same as card 8's file.
import { redirect } from 'next/navigation'
import { currentUser } from '@atlas/auth'
import type { Role } from '@prisma/barname-client'
import { authOptions } from '@/lib/auth'
import { getCarrierId } from '@/lib/server/tenant'

export interface ReportViewer {
  userId: string
  role: Role
  carrierId: string
}

export type ReportViewerResult = { viewer: ReportViewer } | { denied: 401 | 403 }

/** §ت۹ — the only two roles with a reports entry at all. */
const REPORT_ROLES: readonly Role[] = ['SYSTEM_ADMIN', 'HQ_EXPERT']

/**
 * Non-throwing resolution, so the export route (`app/api/reports/[key]/export/route.ts`) and the
 * report pages can both call this one function and translate `denied` their own way (JSON 403 vs.
 * `redirect`), instead of the role check existing in two places.
 */
export async function resolveReportViewer(): Promise<ReportViewerResult> {
  const user = await currentUser(authOptions)
  if (!user?.organizationId) return { denied: 401 }

  const role = user.role as unknown as Role
  if (!REPORT_ROLES.includes(role)) return { denied: 403 }

  return {
    viewer: { userId: user.id, role, carrierId: getCarrierId({ carrierId: user.organizationId }) },
  }
}

/** Page-side wrapper: unauthenticated → `/login`, wrong role → `/dashboard` (ت۹: no reports entry
 * for `ISSUER`/`CITY_AGENT` at all, not a disabled one). */
export async function requireReportViewer(): Promise<ReportViewer> {
  const result = await resolveReportViewer()
  if ('viewer' in result) return result.viewer
  redirect(result.denied === 401 ? '/login' : '/dashboard')
}
