import { NextResponse } from 'next/server'
import { Module } from '@/lib/mizban-db'
import { hasModuleAccess } from '@/lib/mizban-current-user'
import { getTenantScope } from '@/lib/tenant-scope'
import { getActiveEvent } from '@/lib/services/event-service'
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

  const items = await getStoredDepositsByPersonIds(tenantId, event.id, [id])
  return NextResponse.json({ success: true, data: { items } })
}
