import { NextRequest, NextResponse } from 'next/server'
import { getTenantScope } from '@/bonyad/lib/hosting/tenant-scope'
import { getActiveEvent, getEventOrThrow } from '@/bonyad/lib/hosting/services/event-service'
import { listPersons, isPersonSortField } from '@/bonyad/lib/hosting/services/stats-service'
import { PersonStatus, Gender, AgeGroup, PresenceStatus, EventStatus, Role } from '@/bonyad/lib/hosting/db'

export async function GET(req: NextRequest) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: true, data: { items: [], total: 0 } })

  const { searchParams } = new URL(req.url)

  // eventId=all یعنی افراد همه‌ی دوره‌ها؛ eventId=<id> یعنی همان دوره؛ بدون پارامتر یعنی دوره‌ی فعال (رفتار پیش‌فرض صفحه‌ی میهمانان)
  const eventIdParam = searchParams.get('eventId')
  let eventId: string | undefined
  const canViewHistory = user.role === Role.ADMIN || user.role === Role.SUPERADMIN
  if (eventIdParam === 'all') {
    if (!canViewHistory) return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
    eventId = undefined
  } else if (eventIdParam) {
    try {
      const event = await getEventOrThrow(tenantId, eventIdParam)
      if (!canViewHistory && event.status !== EventStatus.ACTIVE) {
        return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
      }
      eventId = event.id
    } catch {
      return NextResponse.json({ success: true, data: { items: [], total: 0 } })
    }
  } else {
    const activeEvent = await getActiveEvent(tenantId)
    if (!activeEvent) return NextResponse.json({ success: true, data: { items: [], total: 0 } })
    eventId = activeEvent.id
  }

  const search = searchParams.get('search') ?? undefined
  const statusParam = searchParams.get('status')
  const status =
    statusParam === 'REGISTRATION' ? 'REGISTRATION' : statusParam && statusParam in PersonStatus ? (statusParam as PersonStatus) : undefined
  const registrationStatusParam = searchParams.get('registrationStatus')
  const REGISTRATION_STATUS_VALUES = [PersonStatus.REGISTERED, PersonStatus.TENTATIVE, PersonStatus.NO_SHOW] as string[]
  const registrationStatus =
    registrationStatusParam && REGISTRATION_STATUS_VALUES.includes(registrationStatusParam)
      ? (registrationStatusParam as typeof PersonStatus.REGISTERED | typeof PersonStatus.TENTATIVE | typeof PersonStatus.NO_SHOW)
      : undefined
  const genderParam = searchParams.get('gender')
  const gender = genderParam && genderParam in Gender ? (genderParam as Gender) : undefined
  const ageGroupParam = searchParams.get('ageGroup')
  const ageGroup = ageGroupParam && ageGroupParam in AgeGroup ? (ageGroupParam as AgeGroup) : undefined
  const hasCardParam = searchParams.get('hasCard')
  const hasCard = hasCardParam === 'true' ? true : hasCardParam === 'false' ? false : undefined
  const isSupervisorParam = searchParams.get('isSupervisor')
  const isSupervisor = isSupervisorParam === 'true' ? true : isSupervisorParam === 'false' ? false : undefined
  const presenceStatusParam = searchParams.get('presenceStatus')
  const presenceStatus =
    presenceStatusParam && presenceStatusParam in PresenceStatus ? (presenceStatusParam as PresenceStatus) : undefined
  const sortByParam = searchParams.get('sortBy')
  const sortBy = sortByParam && isPersonSortField(sortByParam) ? sortByParam : undefined
  const sortOrder = searchParams.get('sortOrder') === 'asc' ? 'asc' : 'desc'
  const page = Math.max(1, Number(searchParams.get('page') ?? 1))
  const pageSize = Math.min(50, Math.max(1, Number(searchParams.get('pageSize') ?? 10)))

  const result = await listPersons(tenantId, eventId, {
    search,
    status,
    registrationStatus,
    gender,
    ageGroup,
    hasCard,
    isSupervisor,
    presenceStatus,
    sortBy,
    sortOrder,
    page,
    pageSize,
  })
  return NextResponse.json({ success: true, data: result })
}
