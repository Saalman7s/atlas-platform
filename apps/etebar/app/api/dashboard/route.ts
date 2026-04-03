import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/current-user'
import { getDashboardData } from '@/lib/dashboard/get-dashboard-data'

export async function GET() {
  try {
    const user = await requireAuth()
    const data = await getDashboardData(user)
    return NextResponse.json({ success: true, data })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'UNAUTHORIZED'
    const status = message === 'FORBIDDEN' ? 403 : 401
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status })
  }
}
