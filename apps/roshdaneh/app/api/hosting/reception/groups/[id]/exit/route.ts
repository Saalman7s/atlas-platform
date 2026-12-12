import { NextResponse } from 'next/server'
import { Module } from '@/bonyad/lib/hosting/db'
import { hasModuleAccess } from '@/bonyad/lib/hosting/current-user'
import { getTenantScope } from '@/bonyad/lib/hosting/tenant-scope'
import { getActiveEvent } from '@/bonyad/lib/hosting/services/event-service'
import { getSettings } from '@/bonyad/lib/hosting/services/settings-service'
import { exitGroup } from '@/bonyad/lib/hosting/services/group-service'
import { sendTemplateSms } from '@/bonyad/lib/hosting/services/sms-service'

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
    const group = await exitGroup(tenantId, event.id, id, user.id)

    if (group?.supervisor?.mobile) {
      await getSettings(tenantId)
        .then((settings) =>
          sendTemplateSms(tenantId, 'GROUP_EXIT_CONFIRMED', group.supervisor!.mobile!, {
            NAME: `${group.supervisor!.firstName} ${group.supervisor!.lastName}`,
            GROUP_CODE: String(group.code),
            EVENT_NAME: event.name,
            VENUE_NAME: settings.venueName,
          })
        )
        .catch(() => {})
    }

    return NextResponse.json({ success: true, data: { group } })
  } catch (e) {
    return NextResponse.json({ success: false, error: (e as Error).message }, { status: 400 })
  }
}
