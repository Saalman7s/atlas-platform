import { NextRequest, NextResponse } from 'next/server'
import { Module, EntryDirection, Gender, PersonType } from '@/bonyad/lib/hosting/db'
import { hasModuleAccess } from '@/bonyad/lib/hosting/current-user'
import { getTenantScope } from '@/bonyad/lib/hosting/tenant-scope'
import { registerEntrySchema } from '@/bonyad/lib/hosting/validations/gate'
import { getActiveEvent } from '@/bonyad/lib/hosting/services/event-service'
import { registerEntry, listEntries, isEntrySortField } from '@/bonyad/lib/hosting/services/entry-service'

export async function GET(req: NextRequest) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId || !hasModuleAccess(user, Module.GATE)) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const event = await getActiveEvent(tenantId)
  if (!event) return NextResponse.json({ success: true, data: { items: [], total: 0 } })

  const { searchParams } = new URL(req.url)
  const search = searchParams.get('search') ?? undefined
  const directionParam = searchParams.get('direction')
  const direction = directionParam && directionParam in EntryDirection ? (directionParam as EntryDirection) : undefined
  const genderParam = searchParams.get('gender')
  const gender = genderParam && genderParam in Gender ? (genderParam as Gender) : undefined
  const personTypeParam = searchParams.get('personType')
  const personType = personTypeParam && personTypeParam in PersonType ? (personTypeParam as PersonType) : undefined
  const sortByParam = searchParams.get('sortBy')
  const sortBy = sortByParam && isEntrySortField(sortByParam) ? sortByParam : undefined
  const sortOrder = searchParams.get('sortOrder') === 'asc' ? 'asc' : 'desc'
  const page = Math.max(1, Number(searchParams.get('page') ?? 1))
  const pageSize = Math.min(50, Math.max(1, Number(searchParams.get('pageSize') ?? 10)))

  const result = await listEntries(tenantId, event.id, { search, direction, gender, personType, sortBy, sortOrder, page, pageSize })
  return NextResponse.json({ success: true, data: result })
}

export async function POST(req: NextRequest) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (!hasModuleAccess(user, Module.GATE)) {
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
