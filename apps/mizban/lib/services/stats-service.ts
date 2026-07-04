import { db, CardStatus, Gender, AgeGroup } from '@/lib/db'

export async function getEventStats(tenantId: string, eventId: string) {
  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)

  const [
    groupCount,
    personCount,
    byGender,
    byAgeGroup,
    cardCount,
    entriesToday,
    entriesTotal,
    distinctEnteredPersons,
    depositStoredCount,
    byVehicleType,
  ] = await Promise.all([
    db.group.count({ where: { tenantId, eventId } }),
    db.person.count({ where: { tenantId, eventId } }),
    db.person.groupBy({ by: ['gender'], where: { tenantId, eventId }, _count: true }),
    db.person.groupBy({ by: ['ageGroup'], where: { tenantId, eventId }, _count: true }),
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
    cardCount,
    entriesToday,
    entriesTotal,
    personsWithEntryCount: distinctEnteredPersons.length,
    depositStoredCount,
    carCount: byVehicleType.find((v) => v.type === 'CAR')?._count ?? 0,
    motorcycleCount: byVehicleType.find((v) => v.type === 'MOTORCYCLE')?._count ?? 0,
  }
}

export async function listPersons(
  tenantId: string,
  eventId: string,
  params: { search?: string; page: number; pageSize: number }
) {
  const { search, page, pageSize } = params
  const cardNumberFilter = search && /^\d+$/.test(search) ? Number(search) : undefined

  const where = {
    tenantId,
    eventId,
    ...(search
      ? {
          OR: [
            { firstName: { contains: search, mode: 'insensitive' as const } },
            { lastName: { contains: search, mode: 'insensitive' as const } },
            { nationalCode: { contains: search } },
            ...(cardNumberFilter !== undefined ? [{ card: { number: cardNumberFilter } }] : []),
          ],
        }
      : {}),
  }

  const [items, total] = await Promise.all([
    db.person.findMany({
      where,
      include: { group: { select: { id: true, code: true } }, card: { select: { number: true, status: true } } },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    db.person.count({ where }),
  ])

  return { items, total }
}
