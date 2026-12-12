import { NextRequest, NextResponse } from 'next/server'
import { Role } from '@/lib/hosting/db'
import { getTenantScope } from '@/lib/hosting/tenant-scope'
import { getFinalReport } from '@/lib/hosting/services/report-service'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (user.role !== Role.ADMIN && user.role !== Role.SUPERADMIN) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const { eventId } = await params
  try {
    const report = await getFinalReport(tenantId, eventId)
    return NextResponse.json({ success: true, data: report })
  } catch {
    return NextResponse.json({ success: false, error: 'دوره یافت نشد' }, { status: 404 })
  }
}
