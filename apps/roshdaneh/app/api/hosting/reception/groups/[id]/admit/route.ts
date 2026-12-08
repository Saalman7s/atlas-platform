import { NextRequest, NextResponse } from 'next/server'
import { Module, PersonStatus } from '@/bonyad/lib/hosting/db'
import { hasModuleAccess } from '@/bonyad/lib/hosting/current-user'
import { getTenantScope } from '@/bonyad/lib/hosting/tenant-scope'
import { updatePersonSchema, type UpdatePersonValues } from '@/bonyad/lib/hosting/validations/reception'
import { getActiveEvent } from '@/bonyad/lib/hosting/services/event-service'
import { getSettings } from '@/bonyad/lib/hosting/services/settings-service'
import { admitGroup, getGroupDetail } from '@/bonyad/lib/hosting/services/group-service'
import { createIdDocDeposit } from '@/bonyad/lib/hosting/services/deposit-service'
import { sendTemplateSms } from '@/bonyad/lib/hosting/services/sms-service'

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
  let supervisorUpdates: Partial<UpdatePersonValues> | undefined
  if (body && Object.keys(body).length > 0) {
    const parsed = updatePersonSchema.partial().safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
    }
    supervisorUpdates = parsed.data
  }

  try {
    const before = await getGroupDetail(tenantId, event.id, id)
    const wasRegistered =
      before?.supervisor?.status === PersonStatus.REGISTERED || before?.supervisor?.status === PersonStatus.TENTATIVE

    const group = await admitGroup(tenantId, event.id, id, supervisorUpdates)

    let depositReceiptNumber: number | undefined
    let settings: Awaited<ReturnType<typeof getSettings>> | undefined
    if (wasRegistered) {
      settings = await getSettings(tenantId)
      const idDocType = supervisorUpdates?.idDocType ?? before?.supervisor?.idDocType
      if (group?.supervisorId && settings.enableDeposits && idDocType) {
        const deposit = await createIdDocDeposit(tenantId, event.id, user.id, group.supervisorId, idDocType)
        depositReceiptNumber = deposit.receiptNumber
      }
    }

    if (wasRegistered && group?.supervisor?.mobile) {
      await sendTemplateSms(tenantId, 'ADMISSION_CONFIRMED', group.supervisor.mobile, {
        NAME: `${group.supervisor.firstName} ${group.supervisor.lastName}`,
        GROUP_CODE: String(group.code),
        EVENT_NAME: event.name,
        VENUE_NAME: settings?.venueName ?? '',
      }).catch(() => {})
    }

    return NextResponse.json({ success: true, data: { group, depositReceiptNumber } })
  } catch (e) {
    return NextResponse.json({ success: false, error: (e as Error).message }, { status: 400 })
  }
}
