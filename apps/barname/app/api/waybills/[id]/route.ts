// Card 22 — the two missing flow transitions (issue → distribution):
// `REGISTERED → IN_TRANSIT` (origin issuer, «ارسال شد») and `IN_TRANSIT → AWAITING_DISTRIBUTION`
// (destination city agent, «رسید به شعبه»). Shape follows `../route.ts`'s POST: fresh
// `db.user.findUnique` for `branchId` (session never carries it — same reason documented there
// and in `app/dashboard/distribution/_lib/distribution-access.ts`), `getCarrierId` scoping,
// `logActivity` inside the same transaction as the write.
//
// Transition guard is a conditional `updateMany` (`where: { id, carrierId, <branch>, status:
// <from> }`), not a `findFirst` check followed by a separate `update` — two concurrent requests
// for the same waybill (a double-tap on a slow tablet connection, card 9's real device) would
// otherwise both pass the read and both write, the second one silently re-logging a transition
// that already happened. `count === 0` means the row didn't match on *some* axis; a cheap
// read-after-the-fact (never inside the write transaction) turns that into the right status code
// without reintroducing the race for the success path.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { currentUser } from '@atlas/auth'
import type { Role } from '@prisma/barname-client'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { getCarrierId } from '@/lib/server/tenant'
import { logActivity } from '@/lib/server/activity-log'

/** `sessionUser.role` is typed `AtlasRole` by `@atlas/auth`; the runtime value is always one of
 * this app's four roles. Cast once here, never compare `=== 'ISSUER'` directly (TS2367). */
function roleOf(sessionUser: { role: unknown }): Role {
  return sessionUser.role as unknown as Role
}

const patchSchema = z.object({ action: z.enum(['DISPATCH', 'ARRIVE']) }).strict()

interface RouteParams {
  params: Promise<{ id: string }>
}

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  const sessionUser = await currentUser(authOptions)
  if (!sessionUser) return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 401 })

  const { id } = await params

  const body = await req.json().catch(() => null)
  if (body === null) return NextResponse.json({ error: 'بدنه‌ی درخواست نامعتبر است' }, { status: 400 })
  const parsed = patchSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 400 })
  }

  const role = roleOf(sessionUser)
  const carrierId = getCarrierId({ carrierId: sessionUser.organizationId })
  const userEmail = sessionUser.phone ?? sessionUser.email ?? ''

  // 🔴 originBranchId/destBranchId never come from the request — the branch to match against is
  // always the signed-in user's own, read fresh from `db.user` (same reason as `../route.ts`'s
  // POST: §ت۹ "متصدی/نماینده فقط شعبه‌ی خودش").
  const me = await db.user.findUnique({ where: { id: sessionUser.id }, select: { branchId: true } })
  if (!me?.branchId) return NextResponse.json({ error: 'کاربر به شعبه‌ای متصل نیست' }, { status: 400 })

  const transition =
    parsed.data.action === 'DISPATCH'
      ? {
          requiredRole: 'ISSUER' as const,
          branchField: 'originBranchId' as const,
          from: 'REGISTERED' as const,
          to: 'IN_TRANSIT' as const,
          logAction: 'WAYBILL_DISPATCHED',
          describe: (number: string) => `بارنامه ${number} ارسال شد`,
          wrongStatusMessage: 'این بارنامه در وضعیت صادرشده نیست',
        }
      : {
          requiredRole: 'CITY_AGENT' as const,
          branchField: 'destBranchId' as const,
          from: 'IN_TRANSIT' as const,
          to: 'AWAITING_DISTRIBUTION' as const,
          logAction: 'WAYBILL_ARRIVED',
          describe: (number: string) => `بارنامه ${number} به شعبه رسید`,
          wrongStatusMessage: 'این بارنامه در وضعیت ارسال‌شده نیست',
        }

  if (role !== transition.requiredRole) {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const branchFilter = { [transition.branchField]: me.branchId } as Record<string, string>

  const updated = await db.$transaction(async (tx) => {
    const { count } = await tx.waybill.updateMany({
      where: { id, carrierId, status: transition.from, ...branchFilter },
      data: { status: transition.to },
    })
    if (count === 0) return null

    const waybill = await tx.waybill.findUniqueOrThrow({ where: { id } })
    await logActivity(tx, {
      userId: sessionUser.id,
      userEmail,
      action: transition.logAction,
      entity: 'Waybill',
      entityId: waybill.id,
      description: transition.describe(waybill.number),
      carrierId,
    })
    return waybill
  })

  if (!updated) {
    // Diagnose why the conditional update matched nothing — never inside the write transaction,
    // this is read-only and purely for the error status code.
    const existing = await db.waybill.findFirst({ where: { id, carrierId } })
    if (!existing) return NextResponse.json({ error: 'بارنامه یافت نشد' }, { status: 404 })
    if (existing[transition.branchField] !== me.branchId) {
      return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 })
    }
    return NextResponse.json({ error: transition.wrongStatusMessage }, { status: 409 })
  }

  return NextResponse.json({ success: true, data: updated })
}
