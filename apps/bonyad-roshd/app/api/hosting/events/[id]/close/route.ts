import { NextRequest, NextResponse } from 'next/server'
import { Role } from '@/lib/hosting/db'
import { getTenantScope } from '@/lib/hosting/tenant-scope'
import { closeEvent } from '@/lib/hosting/services/event-service'

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (user.role !== Role.ADMIN && user.role !== Role.SUPERADMIN) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const { id } = await params
  try {
    const closed = await closeEvent(tenantId, id)
    return NextResponse.json({ success: true, data: closed })
  } catch {
    return NextResponse.json({ success: false, error: 'دوره یافت نشد' }, { status: 404 })
  }
}
