import { NextRequest, NextResponse } from 'next/server'
import { Module } from '@/bonyad/lib/hosting/db'
import { hasModuleAccess } from '@/bonyad/lib/hosting/current-user'
import { getTenantScope } from '@/bonyad/lib/hosting/tenant-scope'
import { scanCardSchema } from '@/bonyad/lib/hosting/validations/gate'
import { getActiveEvent } from '@/bonyad/lib/hosting/services/event-service'
import { scanCard } from '@/bonyad/lib/hosting/services/entry-service'

export async function POST(req: NextRequest) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (!hasModuleAccess(user, Module.GATE)) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const parsed = scanCardSchema.safeParse(await req.json())
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
  }

  const event = await getActiveEvent(tenantId)
  if (!event) return NextResponse.json({ success: false, error: 'دوره‌ی فعالی وجود ندارد' }, { status: 400 })

  try {
    const result = await scanCard(tenantId, event.id, parsed.data.cardNumber)
    return NextResponse.json({ success: true, data: result })
  } catch (e) {
    const message = e instanceof Error ? e.message.replace(/^NOT_FOUND:\s*/, '') : 'خطا در اسکن کارت'
    return NextResponse.json({ success: false, error: message }, { status: 404 })
  }
}
