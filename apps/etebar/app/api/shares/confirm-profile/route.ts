import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireSession } from '@/lib/api-helpers'
import { getShareEligibility } from '@/lib/personnel/share-eligibility'
import { shareEligibilityMessage } from '@/lib/personnel/share-eligibility-messages'
import { computeProfileHash } from '@/lib/personnel/profile-confirmation'
import { getTenantName } from '@/lib/organization/tenant-name'

const confirmSchema = z.object({ accepted: z.literal(true, { message: 'برای ادامه باید اطلاعات خود را تأیید کنید' }) })

/**
 * POST /api/shares/confirm-profile (my-shares-v2 PACK §۱.۱ و §۲) — عمل خود عضو.
 * تنها مسیری که `profileConfirmedAt`/`profileConfirmedHash` را پر می‌کند؛ ورود/اکسل/seed/مدیر پرشان
 * نمی‌کنند. پیش‌نیاز: همهٔ دروازه‌های `getShareEligibility` غیر از خود `PROFILE_NOT_CONFIRMED`.
 */
export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const personnel = await db.personnel.findFirst({
    where: {
      OR: [
        ...(user.phone ? [{ mobile: user.phone }] : []),
        ...(user.email ? [{ email: user.email }] : []),
      ],
      deletedAt: null,
    },
  })
  if (!personnel) return jsonError('رکورد پرسنلی برای حساب شما یافت نشد', 404)

  const parsed = confirmSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const eligibility = await getShareEligibility(personnel)
  if (!eligibility.ok && eligibility.reason !== 'PROFILE_NOT_CONFIRMED') {
    return NextResponse.json(
      {
        success: false,
        error: eligibility.reason,
        message: shareEligibilityMessage(eligibility.reason, await getTenantName(personnel.organizationId)),
      },
      { status: 403 },
    )
  }

  const profileConfirmedAt = new Date()
  await db.personnel.update({
    where: { id: personnel.id },
    data: { profileConfirmedAt, profileConfirmedHash: computeProfileHash(personnel) },
  })

  return NextResponse.json({ success: true, data: { profileConfirmedAt } })
}
