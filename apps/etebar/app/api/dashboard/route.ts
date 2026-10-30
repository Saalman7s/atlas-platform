import { NextResponse } from 'next/server'
import { requireRole } from '@/lib/current-user'
import { getDashboardData } from '@/lib/dashboard/get-dashboard-data'
import { FULL_ACCESS_ROLES } from '@/lib/authz/roles'

export async function GET() {
  try {
    // کارت ETB-M5 — این KPI سازمانی (تعداد پرسنل/تأمین‌کننده/قرارداد و مانده‌ی اقساط) است، نه
    // پنل شخصی؛ پنل شخصی پرسنل از /api/personnel/me و /api/shares/me می‌آید
    const user = await requireRole(FULL_ACCESS_ROLES)
    const data = await getDashboardData(user)
    return NextResponse.json({ success: true, data })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'UNAUTHORIZED'
    const status = message === 'FORBIDDEN' ? 403 : 401
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status })
  }
}
