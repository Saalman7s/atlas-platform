import { NextRequest, NextResponse } from 'next/server'
import { Module } from '@/bonyad/lib/hosting/db'
import { hasModuleAccess } from '@/bonyad/lib/hosting/current-user'
import { getTenantScope } from '@/bonyad/lib/hosting/tenant-scope'
import { getActiveEvent } from '@/bonyad/lib/hosting/services/event-service'
import { removeVehicle } from '@/bonyad/lib/hosting/services/vehicle-service'

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (!hasModuleAccess(user, Module.RECEPTION)) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const { id } = await params
  const event = await getActiveEvent(tenantId)
  if (!event) return NextResponse.json({ success: false, error: 'دوره‌ی فعالی وجود ندارد' }, { status: 400 })

  try {
    await removeVehicle(tenantId, event.id, id)
    return NextResponse.json({ success: true, data: null })
  } catch (e) {
    const message = e instanceof Error && e.message.startsWith('NOT_FOUND:') ? e.message.replace('NOT_FOUND: ', '') : 'خطا در حذف خودرو'
    return NextResponse.json({ success: false, error: message }, { status: 404 })
  }
}
