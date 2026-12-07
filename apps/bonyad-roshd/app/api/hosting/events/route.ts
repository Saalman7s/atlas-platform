import { NextRequest, NextResponse } from 'next/server'
import { Role } from '@/lib/hosting/db'
import { getTenantScope } from '@/lib/hosting/tenant-scope'
import { createEventSchema } from '@/lib/hosting/validations/event'
import { createEvent, listEvents } from '@/lib/hosting/services/event-service'

export async function GET() {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (user.role !== Role.ADMIN && user.role !== Role.SUPERADMIN) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const items = await listEvents(tenantId)
  return NextResponse.json({ success: true, data: items })
}

export async function POST(req: NextRequest) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (user.role !== Role.ADMIN && user.role !== Role.SUPERADMIN) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const parsed = createEventSchema.safeParse(await req.json())
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
  }

  const created = await createEvent(tenantId, parsed.data)
  return NextResponse.json({ success: true, data: created }, { status: 201 })
}
