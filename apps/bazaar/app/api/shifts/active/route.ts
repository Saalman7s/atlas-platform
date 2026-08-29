// GET /api/shifts/active — شیفت باز فعلی کاربر لاگین‌شده (یا null اگر نداشت)
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireSession } from '../../products/_helpers'

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!user.organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const shift = await db.shift.findFirst({
    where: { openedById: user.id, organizationId: user.organizationId, status: 'OPEN' },
    orderBy: { openedAt: 'desc' },
  })

  return NextResponse.json({ success: true, data: shift })
}
