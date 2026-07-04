import { NextRequest, NextResponse } from 'next/server'
import { Role } from '@/lib/db'
import { getTenantScope } from '@/lib/tenant-scope'
import { createDepositSchema } from '@/lib/validations/deposit'
import { getActiveEvent } from '@/lib/services/event-service'
import { getSettings } from '@/lib/services/settings-service'
import { createDeposit } from '@/lib/services/deposit-service'

export async function POST(req: NextRequest) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (user.role !== Role.ADMIN && user.role !== Role.DEPOSIT) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const settings = await getSettings(tenantId)
  if (!settings.enableDeposits) {
    return NextResponse.json({ success: false, error: 'ماژول امانات برای این مستأجر فعال نیست' }, { status: 400 })
  }

  const parsed = createDepositSchema.safeParse(await req.json())
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
  }

  const event = await getActiveEvent(tenantId)
  if (!event) return NextResponse.json({ success: false, error: 'دوره‌ی فعالی وجود ندارد' }, { status: 400 })

  const deposit = await createDeposit(tenantId, event.id, user.id, parsed.data)
  return NextResponse.json({ success: true, data: deposit }, { status: 201 })
}
