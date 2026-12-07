import { NextResponse } from 'next/server'
import { Module } from '@/lib/hosting/db'
import { hasModuleAccess } from '@/lib/hosting/current-user'
import { getTenantScope } from '@/lib/hosting/tenant-scope'
import { getActiveEvent } from '@/lib/hosting/services/event-service'
import { cancelPerson } from '@/lib/hosting/services/group-service'

export async function PATCH(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (!hasModuleAccess(user, Module.RECEPTION)) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const { id } = await params
  const event = await getActiveEvent(tenantId)
  if (!event) return NextResponse.json({ success: false, error: 'دوره‌ی فعالی وجود ندارد' }, { status: 400 })

  try {
    const person = await cancelPerson(tenantId, event.id, id)
    return NextResponse.json({ success: true, data: { person } })
  } catch (e) {
    const message = e instanceof Error ? e.message.replace(/^NOT_FOUND:\s*/, '') : 'خطا در لغو ثبت میهمان'
    return NextResponse.json({ success: false, error: message }, { status: 400 })
  }
}
