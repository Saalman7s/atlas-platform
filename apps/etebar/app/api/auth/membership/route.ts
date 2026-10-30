import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireSession } from '@/lib/api-helpers'

/**
 * GET /api/auth/membership
 * برای بج کنار نام در منوی کاربر: «سهامدار» اگر پرسنلِ هم‌شماره سهم (>۰) یا شماره عضویت دارد،
 * در غیر این صورت «پرسنل». کد ملی برای زیرعنوان منو وقتی موبایل ندارد.
 */
export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!user.phone) return NextResponse.json({ success: true, isShareholder: false, nationalCode: null })

  const personnel = await db.personnel.findFirst({
    where: { mobile: user.phone, deletedAt: null },
    select: { id: true, nationalCode: true, membershipNumber: true },
  })
  const share = personnel
    ? await db.share.findUnique({
        where: { personnelId: personnel.id },
        select: { quantity: true, membershipNumber: true },
      })
    : null

  const isShareholder =
    !!personnel && ((share?.quantity ?? 0) > 0 || share?.membershipNumber != null || !!personnel.membershipNumber)

  return NextResponse.json({ success: true, isShareholder, nationalCode: personnel?.nationalCode ?? null })
}
