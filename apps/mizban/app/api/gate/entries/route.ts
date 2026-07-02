import { NextRequest, NextResponse } from 'next/server'
import { Role } from '@/lib/db'
import { getTenantScope } from '@/lib/tenant-scope'
import { registerEntrySchema } from '@/lib/validations/gate'
import { getActiveEvent } from '@/lib/services/event-service'
import { registerEntry } from '@/lib/services/entry-service'

export async function POST(req: NextRequest) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (user.role !== Role.ADMIN && user.role !== Role.GATE) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const parsed = registerEntrySchema.safeParse(await req.json())
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
  }

  const event = await getActiveEvent(tenantId)
  if (!event) return NextResponse.json({ success: false, error: 'دوره‌ی فعالی وجود ندارد' }, { status: 400 })

  try {
    const result = await registerEntry(tenantId, event.id, user.id, parsed.data.cardNumber)
    return NextResponse.json({ success: true, data: result })
  } catch (e) {
    const message = e instanceof Error ? e.message.replace(/^NOT_FOUND:\s*/, '') : 'خطا در ثبت ورود'
    return NextResponse.json({ success: false, error: message }, { status: 404 })
  }
}
