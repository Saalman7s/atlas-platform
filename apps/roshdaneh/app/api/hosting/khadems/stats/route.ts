import { NextResponse } from 'next/server'
import { Role } from '@/bonyad/lib/hosting/db'
import { getTenantScope } from '@/bonyad/lib/hosting/tenant-scope'
import { getActiveEvent } from '@/bonyad/lib/hosting/services/event-service'
import { getKhademStats } from '@/bonyad/lib/hosting/services/khadem-service'

export async function GET() {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (user.role !== Role.ADMIN && user.role !== Role.SUPERADMIN) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const event = await getActiveEvent(tenantId)
  if (!event) return NextResponse.json({ success: true, data: { total: 0, insideCount: 0, tempOutCount: 0, notEnteredCount: 0, cardCount: 0 } })

  const stats = await getKhademStats(tenantId, event.id)
  return NextResponse.json({ success: true, data: stats })
}
