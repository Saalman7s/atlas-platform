import { NextRequest, NextResponse } from 'next/server'
import { Role } from '@/lib/db'
import { getTenantScope } from '@/lib/tenant-scope'
import { lookupSchema } from '@/lib/validations/reception'
import { getActiveEvent } from '@/lib/services/event-service'
import { findGroupByNationalCode } from '@/lib/services/group-service'

// کد ملی هرگز در query نمی‌آید؛ به همین دلیل جست‌وجو با POST + body انجام می‌شود.
export async function POST(req: NextRequest) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (user.role !== Role.ADMIN && user.role !== Role.RECEPTION) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const parsed = lookupSchema.safeParse(await req.json())
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
  }

  const event = await getActiveEvent(tenantId)
  if (!event) return NextResponse.json({ success: false, error: 'دوره‌ی فعالی وجود ندارد' }, { status: 400 })

  const group = await findGroupByNationalCode(tenantId, event.id, parsed.data.nationalCode)
  return NextResponse.json({ success: true, data: { found: !!group, group } })
}
