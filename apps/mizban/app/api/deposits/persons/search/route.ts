import { NextRequest, NextResponse } from 'next/server'
import { Role } from '@/lib/db'
import { getTenantScope } from '@/lib/tenant-scope'
import { getActiveEvent } from '@/lib/services/event-service'
import { getSettings } from '@/lib/services/settings-service'
import { searchPresentPersons } from '@/lib/services/person-service'

export async function GET(req: NextRequest) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (user.role !== Role.ADMIN && user.role !== Role.DEPOSIT) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const settings = await getSettings(tenantId)
  if (!settings.enableDeposits) {
    return NextResponse.json({ success: false, error: 'ماژول امانات برای این مستأجر فعال نیست' }, { status: 400 })
  }

  const event = await getActiveEvent(tenantId)
  if (!event) return NextResponse.json({ success: true, data: [] })

  const q = new URL(req.url).searchParams.get('q') ?? ''
  const items = await searchPresentPersons(tenantId, event.id, q)
  return NextResponse.json({ success: true, data: items })
}
