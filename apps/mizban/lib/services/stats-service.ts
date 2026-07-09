import { db, CardStatus, Gender, AgeGroup, PersonStatus, PresenceStatus } from '@/lib/db'
import { getMealWindows, parseHHMM } from '@/lib/services/meal-service'

export async function getEventStats(tenantId: string, eventId: string) {
  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)

  const [
    groupCount,
    personCount,
    byGender,
    byAgeGroup,
    byAdmittedGender,
    byAdmittedAgeGroup,
    byStatus,
    byPresenceStatus,
    cardCount,
    entriesToday,
    entriesTotal,
    distinctEnteredPersons,
    depositStoredCount,
    byVehicleType,
  ] = await Promise.all([
    db.group.count({ where: { tenantId, eventId } }),
    db.person.count({ where: { tenantId, eventId, status: { not: PersonStatus.CANCELLED } } }),
    db.person.groupBy({ by: ['gender'], where: { tenantId, eventId, status: { not: PersonStatus.CANCELLED } }, _count: true }),
    db.person.groupBy({ by: ['ageGroup'], where: { tenantId, eventId, status: { not: PersonStatus.CANCELLED } }, _count: true }),
    db.person.groupBy({ by: ['gender'], where: { tenantId, eventId, status: PersonStatus.ADMITTED }, _count: true }),
    db.person.groupBy({ by: ['ageGroup'], where: { tenantId, eventId, status: PersonStatus.ADMITTED }, _count: true }),
    db.person.groupBy({ by: ['status'], where: { tenantId, eventId }, _count: true }),
    db.person.groupBy({
      by: ['presenceStatus'],
      where: { tenantId, eventId, status: PersonStatus.ADMITTED },
      _count: true,
    }),
    db.card.count({ where: { tenantId, eventId, status: CardStatus.ASSIGNED } }),
    db.entryLog.count({ where: { tenantId, eventId, enteredAt: { gte: todayStart } } }),
    db.entryLog.count({ where: { tenantId, eventId } }),
    db.entryLog.findMany({ where: { tenantId, eventId, personId: { not: null } }, distinct: ['personId'], select: { personId: true } }),
    db.deposit.count({ where: { tenantId, eventId, status: 'STORED' } }),
    db.vehicle.groupBy({ by: ['type'], where: { tenantId, eventId }, _count: true }),
  ])

  return {
    groupCount,
    personCount,
    maleCount: byGender.find((g) => g.gender === Gender.MALE)?._count ?? 0,
    femaleCount: byGender.find((g) => g.gender === Gender.FEMALE)?._count ?? 0,
    under10Count: byAgeGroup.find((g) => g.ageGroup === AgeGroup.UNDER_10)?._count ?? 0,
    over10Count: byAgeGroup.find((g) => g.ageGroup === AgeGroup.OVER_10)?._count ?? 0,
    admittedMaleCount: byAdmittedGender.find((g) => g.gender === Gender.MALE)?._count ?? 0,
    admittedFemaleCount: byAdmittedGender.find((g) => g.gender === Gender.FEMALE)?._count ?? 0,
    admittedUnder10Count: byAdmittedAgeGroup.find((g) => g.ageGroup === AgeGroup.UNDER_10)?._count ?? 0,
    admittedOver10Count: byAdmittedAgeGroup.find((g) => g.ageGroup === AgeGroup.OVER_10)?._count ?? 0,
    registeredCount: byStatus.find((s) => s.status === PersonStatus.REGISTERED)?._count ?? 0,
    admittedCount: byStatus.find((s) => s.status === PersonStatus.ADMITTED)?._count ?? 0,
    exitedCount: byStatus.find((s) => s.status === PersonStatus.EXITED)?._count ?? 0,
    noShowCount: byStatus.find((s) => s.status === PersonStatus.NO_SHOW)?._count ?? 0,
    cancelledCount: byStatus.find((s) => s.status === PersonStatus.CANCELLED)?._count ?? 0,
    insideCount: byPresenceStatus.find((p) => p.presenceStatus === PresenceStatus.INSIDE)?._count ?? 0,
    tempOutCount: byPresenceStatus.find((p) => p.presenceStatus === PresenceStatus.TEMP_OUT)?._count ?? 0,
    notEnteredCount: byPresenceStatus.find((p) => p.presenceStatus === PresenceStatus.NOT_ENTERED)?._count ?? 0,
    cardCount,
    entriesToday,
    entriesTotal,
    personsWithEntryCount: distinctEnteredPersons.length,
    depositStoredCount,
    carCount: byVehicleType.find((v) => v.type === 'CAR')?._count ?? 0,
    motorcycleCount: byVehicleType.find((v) => v.type === 'MOTORCYCLE')?._count ?? 0,
  }
}

export type MealCountBucket = { male: number; female: number; total: number }

/**
 * تعداد لازم برای هر وعده به تفکیک جنسیت (برای برنامه‌ریزی آشپزخانه): فرد «حاضر در آن وعده»
 * حساب می‌شود اگر presenceStatus=INSIDE باشد یا presenceStatus=TEMP_OUT و expectedReturnAt
 * قبل از پایان بازه‌ی همان وعده (امروز) برگردد.
 */
export async function getMealCounts(tenantId: string, eventId: string) {
  const event = await db.event.findFirstOrThrow({ where: { id: eventId, tenantId } })
  const persons = await db.person.findMany({
    where: { tenantId, eventId, status: PersonStatus.ADMITTED },
    select: { gender: true, presenceStatus: true, expectedReturnAt: true },
  })

  const windows = getMealWindows(event)
  const now = new Date()

  const result: Record<'BREAKFAST' | 'LUNCH' | 'DINNER', MealCountBucket> = {
    BREAKFAST: { male: 0, female: 0, total: 0 },
    LUNCH: { male: 0, female: 0, total: 0 },
    DINNER: { male: 0, female: 0, total: 0 },
  }

  for (const w of windows) {
    const windowEnd = parseHHMM(w.end, now)
    for (const person of persons) {
      const present =
        person.presenceStatus === PresenceStatus.INSIDE ||
        (person.presenceStatus === PresenceStatus.TEMP_OUT &&
          person.expectedReturnAt !== null &&
          person.expectedReturnAt.getTime() <= windowEnd.getTime())
      if (!present) continue
      result[w.meal].total += 1
      if (person.gender === Gender.MALE) result[w.meal].male += 1
      else result[w.meal].female += 1
    }
  }

  return result
}

const PERSON_SORT_FIELDS = ['createdAt', 'nationalCode', 'mobile', 'gender', 'ageGroup', 'status', 'name', 'group', 'card'] as const
type PersonSortField = (typeof PERSON_SORT_FIELDS)[number]

export function isPersonSortField(value: string): value is PersonSortField {
  return (PERSON_SORT_FIELDS as readonly string[]).includes(value)
}

function buildPersonOrderBy(sortBy: PersonSortField, sortOrder: 'asc' | 'desc') {
  switch (sortBy) {
    case 'name':
      return [{ firstName: sortOrder }, { lastName: sortOrder }]
    case 'group':
      return { group: { code: sortOrder } }
    case 'card':
      return { card: { number: sortOrder } }
    default:
      return { [sortBy]: sortOrder }
  }
}

export async function listPersons(
  tenantId: string,
  eventId: string,
  params: {
    search?: string
    status?: PersonStatus
    gender?: Gender
    ageGroup?: AgeGroup
    hasCard?: boolean
    isSupervisor?: boolean
    presenceStatus?: PresenceStatus
    sortBy?: PersonSortField
    sortOrder?: 'asc' | 'desc'
    page: number
    pageSize: number
  }
) {
  const { search, status, gender, ageGroup, hasCard, isSupervisor, presenceStatus, sortBy = 'createdAt', sortOrder = 'desc', page, pageSize } = params
  const cardNumberFilter = search && /^\d+$/.test(search) && search.length <= 9 ? Number(search) : undefined

  const where = {
    tenantId,
    eventId,
    ...(status ? { status } : { status: { not: PersonStatus.CANCELLED } }),
    ...(gender ? { gender } : {}),
    ...(ageGroup ? { ageGroup } : {}),
    ...(isSupervisor !== undefined ? { isSupervisor } : {}),
    ...(presenceStatus ? { presenceStatus, status: PersonStatus.ADMITTED } : {}),
    ...(hasCard !== undefined ? { card: hasCard ? { isNot: null } : { is: null } } : {}),
    ...(search
      ? {
          OR: [
            { firstName: { contains: search, mode: 'insensitive' as const } },
            { lastName: { contains: search, mode: 'insensitive' as const } },
            { nationalCode: { contains: search } },
            { mobile: { contains: search } },
            ...(cardNumberFilter !== undefined ? [{ card: { number: cardNumberFilter } }] : []),
          ],
        }
      : {}),
  }

  const [items, total] = await Promise.all([
    db.person.findMany({
      where,
      include: { group: { select: { id: true, code: true } }, card: { select: { number: true, status: true } } },
      orderBy: buildPersonOrderBy(sortBy, sortOrder),
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    db.person.count({ where }),
  ])

  return { items, total }
}
