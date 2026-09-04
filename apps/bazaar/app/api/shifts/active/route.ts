// GET /api/shifts/active — شیفت باز فعلی کاربر لاگین‌شده (یا null اگر نداشت)
//
// ۱۴۰۵/۰۶/۱۲: شیفت خودکار شد. این مسیر دیگر شیفتِ جامانده از روزهای قبل را «فعال»
// گزارش نمی‌کند — همان‌جا در پایان روزِ خودش می‌بنددش و null برمی‌گرداند. باز کردن
// شیفت جدید کار این مسیر نیست (اولین فاکتور/پرداخت آن را باز می‌کند)، چون یک GET
// نباید صرفاً با باز شدن صفحه شیفت بسازد.
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession } from '@/lib/api-helpers'
import { autoCloseStaleShift } from '@/lib/shift/ensure-open-shift'
import { isStaleShift } from '@/lib/shift/is-stale-shift'

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = await getOrgFilter(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const shift = await db.shift.findFirst({
    where: { openedById: user.id, organizationId, status: 'OPEN' },
    orderBy: { openedAt: 'desc' },
  })

  if (shift && isStaleShift(shift.openedAt)) {
    await db.$transaction((tx) => autoCloseStaleShift(tx, { organizationId, shift }))
    return NextResponse.json({ success: true, data: null })
  }

  return NextResponse.json({ success: true, data: shift })
}
