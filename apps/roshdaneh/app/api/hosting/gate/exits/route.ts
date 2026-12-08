import { NextRequest, NextResponse } from 'next/server'
import { Module } from '@/bonyad/lib/hosting/db'
import { hasModuleAccess } from '@/bonyad/lib/hosting/current-user'
import { getTenantScope } from '@/bonyad/lib/hosting/tenant-scope'
import { gateExitSchema } from '@/bonyad/lib/hosting/validations/gate'
import { getActiveEvent } from '@/bonyad/lib/hosting/services/event-service'
import { registerTemporaryExit, registerFullExitFromGate } from '@/bonyad/lib/hosting/services/entry-service'

export async function POST(req: NextRequest) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (!hasModuleAccess(user, Module.GATE)) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const parsed = gateExitSchema.safeParse(await req.json())
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
  }

  const event = await getActiveEvent(tenantId)
  if (!event) return NextResponse.json({ success: false, error: 'دوره‌ی فعالی وجود ندارد' }, { status: 400 })

  try {
    if (parsed.data.mode === 'TEMPORARY') {
      const result = await registerTemporaryExit(
        tenantId,
        event.id,
        user.id,
        parsed.data.cardNumber,
        parsed.data.hoursUntilReturn
      )
      return NextResponse.json({ success: true, data: result })
    }

    const result = await registerFullExitFromGate(
      tenantId,
      event.id,
      user.id,
      parsed.data.cardNumber,
      parsed.data.scope,
      parsed.data.memberPersonIds
    )
    return NextResponse.json({ success: true, data: result })
  } catch (e) {
    const message = e instanceof Error ? e.message.replace(/^NOT_FOUND:\s*/, '') : 'خطا در ثبت خروج'
    return NextResponse.json({ success: false, error: message }, { status: 404 })
  }
}
