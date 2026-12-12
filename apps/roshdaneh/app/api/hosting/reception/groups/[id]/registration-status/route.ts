import { NextRequest, NextResponse } from 'next/server'
import { Module, PersonStatus } from '@/bonyad/lib/hosting/db'
import { hasModuleAccess } from '@/bonyad/lib/hosting/current-user'
import { getTenantScope } from '@/bonyad/lib/hosting/tenant-scope'
import { getActiveEvent } from '@/bonyad/lib/hosting/services/event-service'
import { updateGroupRegistrationStatus } from '@/bonyad/lib/hosting/services/group-service'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (!hasModuleAccess(user, Module.RECEPTION)) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const { id } = await params
  const event = await getActiveEvent(tenantId)
  if (!event) return NextResponse.json({ success: false, error: 'دوره‌ی فعالی وجود ندارد' }, { status: 400 })

  const body = await req.json().catch(() => ({}))
  const validStatuses: string[] = [PersonStatus.REGISTERED, PersonStatus.TENTATIVE, PersonStatus.NO_SHOW]
  if (!validStatuses.includes(body?.status)) {
    return NextResponse.json({ success: false, error: 'وضعیت نامعتبر است' }, { status: 422 })
  }

  try {
    const group = await updateGroupRegistrationStatus(tenantId, event.id, id, body.status)
    return NextResponse.json({ success: true, data: { group } })
  } catch (e) {
    const message = e instanceof Error ? e.message.replace(/^NOT_FOUND:\s*/, '') : 'خطا در تغییر وضعیت ثبت‌نام'
    return NextResponse.json({ success: false, error: message }, { status: 400 })
  }
}
