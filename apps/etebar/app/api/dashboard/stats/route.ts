import { NextResponse } from 'next/server'
import { requireRole } from '@/lib/current-user'
import { getDashboardData } from '@/lib/dashboard/get-dashboard-data'
import { FULL_ACCESS_ROLES } from '@/lib/authz/roles'

export async function GET() {
  try {
    // کارت ETB-M5 — هم‌ارز /api/dashboard (بالا)
    const user = await requireRole(FULL_ACCESS_ROLES)
    const data = await getDashboardData(user)
    return NextResponse.json({ success: true, data: data.kpis })
  } catch (error) {
    const status = error instanceof Error && error.message === 'FORBIDDEN' ? 403 : 401
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status })
  }
}
