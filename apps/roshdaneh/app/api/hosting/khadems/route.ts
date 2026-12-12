import { NextRequest, NextResponse } from 'next/server'
import { Role, PresenceStatus } from '@/bonyad/lib/hosting/db'
import { getTenantScope } from '@/bonyad/lib/hosting/tenant-scope'
import { getActiveEvent } from '@/bonyad/lib/hosting/services/event-service'
import { createKhademSchema } from '@/bonyad/lib/hosting/validations/khadem'
import { createKhadem, isKhademSortField, listKhadems } from '@/bonyad/lib/hosting/services/khadem-service'

export async function GET(req: NextRequest) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (user.role !== Role.ADMIN && user.role !== Role.SUPERADMIN) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const event = await getActiveEvent(tenantId)
  if (!event) return NextResponse.json({ success: true, data: { items: [], total: 0 } })

  const { searchParams } = new URL(req.url)
  const search = searchParams.get('search') ?? undefined
  const khademDepartmentId = searchParams.get('khademDepartmentId') ?? undefined
  const presenceStatusParam = searchParams.get('presenceStatus')
  const presenceStatus =
    presenceStatusParam && presenceStatusParam in PresenceStatus ? (presenceStatusParam as PresenceStatus) : undefined
  const sortByParam = searchParams.get('sortBy')
  const sortBy = sortByParam && isKhademSortField(sortByParam) ? sortByParam : undefined
  const sortOrder = searchParams.get('sortOrder') === 'asc' ? 'asc' : 'desc'
  const page = Math.max(1, Number(searchParams.get('page') ?? 1))
  const pageSize = Math.min(50, Math.max(1, Number(searchParams.get('pageSize') ?? 10)))

  const result = await listKhadems(tenantId, event.id, {
    search,
    khademDepartmentId,
    presenceStatus,
    sortBy,
    sortOrder,
    page,
    pageSize,
  })
  return NextResponse.json({ success: true, data: result })
}

export async function POST(req: NextRequest) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (user.role !== Role.ADMIN && user.role !== Role.SUPERADMIN) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const parsed = createKhademSchema.safeParse(await req.json())
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
  }

  const event = await getActiveEvent(tenantId)
  if (!event) return NextResponse.json({ success: false, error: 'دوره‌ی فعالی وجود ندارد' }, { status: 400 })

  try {
    const created = await createKhadem(tenantId, event.id, user.id, parsed.data)
    return NextResponse.json({ success: true, data: created }, { status: 201 })
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'خطا' }, { status: 400 })
  }
}
