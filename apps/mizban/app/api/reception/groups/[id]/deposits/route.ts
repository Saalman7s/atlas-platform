import { NextResponse } from 'next/server'
import { Module, PersonStatus } from '@/lib/db'
import { hasModuleAccess } from '@/lib/current-user'
import { getTenantScope } from '@/lib/tenant-scope'
import { getActiveEvent } from '@/lib/services/event-service'
import { getGroupDetail } from '@/lib/services/group-service'
import { getStoredDepositsByPersonIds } from '@/lib/services/deposit-service'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (!hasModuleAccess(user, Module.RECEPTION)) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const { id } = await params
  const event = await getActiveEvent(tenantId)
  if (!event) return NextResponse.json({ success: true, data: { items: [] } })

  const group = await getGroupDetail(tenantId, event.id, id)
  if (!group) return NextResponse.json({ success: false, error: 'گروه یافت نشد' }, { status: 404 })

  const personIds = group.members.filter((m) => m.status === PersonStatus.ADMITTED).map((m) => m.id)
  const items = await getStoredDepositsByPersonIds(tenantId, event.id, personIds)
  return NextResponse.json({ success: true, data: { items } })
}
