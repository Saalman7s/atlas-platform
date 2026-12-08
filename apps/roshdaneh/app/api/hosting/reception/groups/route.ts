import { NextRequest, NextResponse } from 'next/server'
import { Module } from '@/bonyad/lib/hosting/db'
import { hasModuleAccess } from '@/bonyad/lib/hosting/current-user'
import { getTenantScope } from '@/bonyad/lib/hosting/tenant-scope'
import { createGroupSchema } from '@/bonyad/lib/hosting/validations/reception'
import { getActiveEvent } from '@/bonyad/lib/hosting/services/event-service'
import { getSettings } from '@/bonyad/lib/hosting/services/settings-service'
import { createGroupWithSupervisor, findGroupByNationalCode } from '@/bonyad/lib/hosting/services/group-service'
import { createIdDocDeposit } from '@/bonyad/lib/hosting/services/deposit-service'
import { assertCapacityAvailable } from '@/bonyad/lib/hosting/services/stats-service'

export async function POST(req: NextRequest) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (!hasModuleAccess(user, Module.RECEPTION)) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const parsed = createGroupSchema.safeParse(await req.json())
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
  }

  const event = await getActiveEvent(tenantId)
  if (!event) return NextResponse.json({ success: false, error: 'دوره‌ی فعالی وجود ندارد' }, { status: 400 })

  // BR-02: کد ملی در هر دوره یکتا؛ بررسی مجدد سمت سرور برای جلوگیری از race با اسکن هم‌زمان.
  const existing = await findGroupByNationalCode(tenantId, event.id, parsed.data.nationalCode)
  if (existing) {
    return NextResponse.json({ success: false, error: 'این کد ملی قبلاً در این دوره ثبت شده است' }, { status: 409 })
  }

  try {
    const additions = { male: parsed.data.gender === 'MALE' ? 1 : 0, female: parsed.data.gender === 'FEMALE' ? 1 : 0 }
    await assertCapacityAvailable(tenantId, event.id, additions)
  } catch (e) {
    return NextResponse.json({ success: false, error: e instanceof Error ? e.message : 'ظرفیت تکمیل شده است' }, { status: 409 })
  }

  const group = await createGroupWithSupervisor(tenantId, event.id, user.id, parsed.data)

  let depositReceiptNumber: number | undefined
  const settings = await getSettings(tenantId)
  if (settings.enableDeposits && group.supervisorId) {
    const deposit = await createIdDocDeposit(tenantId, event.id, user.id, group.supervisorId, parsed.data.idDocType)
    depositReceiptNumber = deposit.receiptNumber
  }

  return NextResponse.json({ success: true, data: { ...group, depositReceiptNumber } }, { status: 201 })
}
