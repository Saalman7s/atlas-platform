import { db, PersonType, PersonStatus } from '@/bonyad/lib/hosting/db'
import type { CreateKhademValues, UpdateKhademValues } from '@/bonyad/lib/hosting/validations/khadem'

const KHADEM_SORT_FIELDS = ['createdAt', 'name', 'department', 'card', 'presenceStatus'] as const
type KhademSortField = (typeof KHADEM_SORT_FIELDS)[number]

export function isKhademSortField(value: string): value is KhademSortField {
  return (KHADEM_SORT_FIELDS as readonly string[]).includes(value)
}

function buildKhademOrderBy(sortBy: KhademSortField, sortOrder: 'asc' | 'desc') {
  switch (sortBy) {
    case 'name':
      return [{ firstName: sortOrder }, { lastName: sortOrder }]
    case 'department':
      return { khademDepartment: { name: sortOrder } }
    case 'card':
      return { card: { number: sortOrder } }
    default:
      return { [sortBy]: sortOrder }
  }
}

export async function listKhadems(
  tenantId: string,
  eventId: string,
  params: {
    search?: string
    khademDepartmentId?: string
    presenceStatus?: 'NOT_ENTERED' | 'INSIDE' | 'TEMP_OUT'
    sortBy?: KhademSortField
    sortOrder?: 'asc' | 'desc'
    page: number
    pageSize: number
  }
) {
  const { search, khademDepartmentId, presenceStatus, sortBy = 'createdAt', sortOrder = 'desc', page, pageSize } = params
  const cardNumberFilter = search && /^\d+$/.test(search) && search.length <= 9 ? Number(search) : undefined

  const where = {
    tenantId,
    eventId,
    personType: PersonType.KHADEM,
    status: { not: PersonStatus.CANCELLED },
    ...(khademDepartmentId ? { khademDepartmentId } : {}),
    ...(presenceStatus ? { presenceStatus } : {}),
    ...(search
      ? {
          OR: [
            { firstName: { contains: search, mode: 'insensitive' as const } },
            { lastName: { contains: search, mode: 'insensitive' as const } },
            { mobile: { contains: search } },
            ...(cardNumberFilter !== undefined ? [{ card: { number: cardNumberFilter } }] : []),
          ],
        }
      : {}),
  }

  const [items, total] = await Promise.all([
    db.person.findMany({
      where,
      include: {
        khademDepartment: { select: { id: true, name: true, parentId: true } },
        card: { select: { number: true, status: true } },
      },
      orderBy: buildKhademOrderBy(sortBy, sortOrder),
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    db.person.count({ where }),
  ])

  return { items, total }
}

export async function getKhademOrThrow(tenantId: string, eventId: string, id: string) {
  const khadem = await db.person.findFirst({
    where: { id, tenantId, eventId, personType: PersonType.KHADEM },
    include: { khademDepartment: { select: { id: true, name: true, parentId: true } }, card: { select: { number: true } } },
  })
  if (!khadem) throw new Error('NOT_FOUND: خادم یافت نشد')
  return khadem
}

async function assertDepartmentActive(tenantId: string, khademDepartmentId: string) {
  const department = await db.khademDepartment.findFirst({ where: { id: khademDepartmentId, tenantId } })
  if (!department) throw new Error('NOT_FOUND: بخش یافت نشد')
  if (!department.active) throw new Error('این بخش غیرفعال است')
}

export async function createKhadem(
  tenantId: string,
  eventId: string,
  createdById: string,
  data: CreateKhademValues
) {
  await assertDepartmentActive(tenantId, data.khademDepartmentId)

  return db.person.create({
    data: {
      tenantId,
      eventId,
      personType: PersonType.KHADEM,
      groupId: null,
      khademDepartmentId: data.khademDepartmentId,
      firstName: data.firstName,
      lastName: data.lastName,
      gender: data.gender,
      mobile: data.mobile || null,
      isMinor: data.isMinor,
      status: PersonStatus.ADMITTED,
      createdById,
    },
  })
}

export async function updateKhadem(tenantId: string, eventId: string, id: string, data: UpdateKhademValues) {
  await getKhademOrThrow(tenantId, eventId, id)
  await assertDepartmentActive(tenantId, data.khademDepartmentId)

  return db.person.update({
    where: { id },
    data: {
      firstName: data.firstName,
      lastName: data.lastName,
      gender: data.gender,
      mobile: data.mobile || null,
      khademDepartmentId: data.khademDepartmentId,
      isMinor: data.isMinor,
    },
  })
}

export async function getKhademStats(tenantId: string, eventId: string) {
  const [total, byPresenceStatus, cardCount] = await Promise.all([
    db.person.count({ where: { tenantId, eventId, personType: PersonType.KHADEM, status: { not: PersonStatus.CANCELLED } } }),
    db.person.groupBy({
      by: ['presenceStatus'],
      where: { tenantId, eventId, personType: PersonType.KHADEM, status: PersonStatus.ADMITTED },
      _count: true,
    }),
    db.card.count({ where: { tenantId, eventId, status: 'ASSIGNED', person: { personType: PersonType.KHADEM } } }),
  ])

  return {
    total,
    insideCount: byPresenceStatus.find((p) => p.presenceStatus === 'INSIDE')?._count ?? 0,
    tempOutCount: byPresenceStatus.find((p) => p.presenceStatus === 'TEMP_OUT')?._count ?? 0,
    notEnteredCount: byPresenceStatus.find((p) => p.presenceStatus === 'NOT_ENTERED')?._count ?? 0,
    cardCount,
  }
}

export type KhademDayAttendance = { date: string; events: { at: Date; direction: 'IN' | 'OUT' }[] }

/**
 * تاریخچه‌ی روزبه‌روز ورود/خروج یک خادم — از EntryLog همان‌طور که getMealCountsByDay در
 * stats-service بازسازی می‌کند (بدون بازآفرینی بازه چون این‌جا فقط لیست خام رویدادها لازم است).
 */
export async function getKhademAttendanceByDay(
  tenantId: string,
  eventId: string,
  personId: string
): Promise<KhademDayAttendance[]> {
  await getKhademOrThrow(tenantId, eventId, personId)

  const entries = await db.entryLog.findMany({
    where: { tenantId, eventId, personId },
    select: { enteredAt: true, direction: true },
    orderBy: { enteredAt: 'asc' },
  })

  const byDay = new Map<string, KhademDayAttendance>()
  for (const e of entries) {
    const date = e.enteredAt.toISOString().slice(0, 10)
    let day = byDay.get(date)
    if (!day) {
      day = { date, events: [] }
      byDay.set(date, day)
    }
    day.events.push({ at: e.enteredAt, direction: e.direction })
  }

  return [...byDay.values()].sort((a, b) => a.date.localeCompare(b.date))
}
