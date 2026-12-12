import {
  db,
  PersonStatus,
  EntryDirection,
  ExitType,
  Gender,
  AgeGroup,
  DepositStatus,
  CardStatus,
  PersonType,
} from '@/bonyad/lib/hosting/db'
import { getMealWindows, parseHHMM } from '@/bonyad/lib/hosting/services/meal-service'
import {
  REPORT_SECTION_IDS,
  STAY_HALF_DAY_MAX_HOURS,
  STAY_ONE_DAY_MAX_HOURS,
  type ReportSectionId,
} from '@/bonyad/lib/hosting/constants/report'

const PUBLIC_REGISTRATION_ACTOR = 'public-registration'

type PersonInterval = { start: Date; end: Date }
type PersonPresence = {
  intervals: PersonInterval[]
  totalHours: number
  firstEntryAt: Date | null
  lastExitAt: Date | null
  distinctDays: number
}

/**
 * جفت‌های IN→OUT را به بازه بدل می‌کند؛ IN بدون OUT بعدی تا closeAt باز می‌ماند (§۲.۱ سند).
 * IN تکراری پشت‌سرهم (بدون OUT میانی) ادامه‌ی همان بازه حساب می‌شود.
 */
function reconstructIntervals(
  entries: { enteredAt: Date; direction: EntryDirection }[],
  closeAt: Date
): PersonPresence {
  const sorted = [...entries].sort((a, b) => a.enteredAt.getTime() - b.enteredAt.getTime())
  const intervals: PersonInterval[] = []
  let openStart: Date | null = null
  let firstEntryAt: Date | null = null
  let lastExitAt: Date | null = null

  for (const e of sorted) {
    if (e.direction === EntryDirection.IN) {
      if (openStart === null) {
        openStart = e.enteredAt
        if (!firstEntryAt) firstEntryAt = e.enteredAt
      }
    } else if (openStart !== null) {
      intervals.push({ start: openStart, end: e.enteredAt })
      lastExitAt = e.enteredAt
      openStart = null
    }
  }
  if (openStart !== null) {
    intervals.push({ start: openStart, end: closeAt })
  }

  const totalHours = intervals.reduce((sum, iv) => sum + (iv.end.getTime() - iv.start.getTime()) / 3_600_000, 0)

  const distinctDaySet = new Set<string>()
  for (const iv of intervals) {
    const cursor = new Date(iv.start)
    cursor.setHours(0, 0, 0, 0)
    const endDay = new Date(iv.end)
    endDay.setHours(0, 0, 0, 0)
    while (cursor.getTime() <= endDay.getTime()) {
      distinctDaySet.add(cursor.toISOString().slice(0, 10))
      cursor.setDate(cursor.getDate() + 1)
    }
  }

  return { intervals, totalHours, firstEntryAt, lastExitAt, distinctDays: distinctDaySet.size }
}

function overlapsWindow(intervals: PersonInterval[], windowStart: Date, windowEnd: Date): boolean {
  return intervals.some((iv) => iv.start.getTime() < windowEnd.getTime() && iv.end.getTime() > windowStart.getTime())
}

export async function getFinalReport(tenantId: string, eventId: string) {
  const event = await db.event.findFirstOrThrow({ where: { id: eventId, tenantId } })
  const closeAt = event.closedAt ?? event.endDate

  const [persons, entries, deposits, vehicleGroups, cardGroups, surveyResponses, surveyTopics, issues, siblingEvents] =
    await Promise.all([
      db.person.findMany({
        where: { tenantId, eventId, personType: PersonType.GUEST },
        select: {
          id: true,
          groupId: true,
          isSupervisor: true,
          gender: true,
          ageGroup: true,
          status: true,
          province: true,
          city: true,
          nationalCode: true,
          createdById: true,
          card: { select: { id: true } },
        },
      }),
      db.entryLog.findMany({
        where: { tenantId, eventId },
        select: { personId: true, direction: true, enteredAt: true, exitType: true },
        orderBy: { enteredAt: 'asc' },
      }),
      db.deposit.findMany({
        where: { tenantId, eventId },
        select: { status: true, items: { select: { quantity: true } } },
      }),
      db.vehicle.groupBy({ by: ['type'], where: { tenantId, eventId }, _count: true }),
      db.card.groupBy({ by: ['status'], where: { tenantId, eventId }, _count: true }),
      db.surveyResponse.findMany({
        where: { tenantId, eventId },
        select: { overallScore: true, npsScore: true, answers: { select: { topicId: true, score: true } } },
      }),
      db.surveyTopic.findMany({ where: { tenantId, active: true }, orderBy: { order: 'asc' } }),
      db.eventIssue.findMany({ where: { tenantId, eventId }, orderBy: { createdAt: 'desc' } }),
      db.event.findMany({ where: { tenantId, id: { not: eventId } }, select: { id: true } }),
    ])

  const activePersons = persons.filter((p) => p.status !== PersonStatus.CANCELLED)
  const groupCount = new Set(activePersons.map((p) => p.groupId)).size

  // --- بازسازی بازه‌های حضور per-person (§۲.۱) ---
  const entriesByPerson = new Map<string, { enteredAt: Date; direction: EntryDirection; exitType: ExitType | null }[]>()
  for (const e of entries) {
    if (!e.personId) continue
    const arr = entriesByPerson.get(e.personId) ?? []
    arr.push({ enteredAt: e.enteredAt, direction: e.direction, exitType: e.exitType })
    entriesByPerson.set(e.personId, arr)
  }

  const supervisorIdByGroup = new Map<string, string>()
  for (const p of persons) {
    if (p.isSupervisor) supervisorIdByGroup.set(p.groupId!, p.id)
  }

  const presenceByPerson = new Map<string, PersonPresence>()
  for (const p of persons) {
    const own = entriesByPerson.get(p.id)
    if (own && own.length > 0) {
      presenceByPerson.set(p.id, reconstructIntervals(own, closeAt))
    }
  }
  // BR-16: اعضای بدون کارت (بدون EntryLog) بازه‌ی سرپرست گروه‌شان را ارث می‌برند.
  for (const p of persons) {
    if (presenceByPerson.has(p.id)) continue
    const supervisorId = supervisorIdByGroup.get(p.groupId!)
    if (supervisorId && supervisorId !== p.id) {
      const supervisorPresence = presenceByPerson.get(supervisorId)
      if (supervisorPresence) presenceByPerson.set(p.id, supervisorPresence)
    }
  }

  // --- overview ---
  const overview = {
    totalPersons: activePersons.length,
    groupCount,
    avgGroupSize: groupCount > 0 ? Number((activePersons.length / groupCount).toFixed(1)) : 0,
    maleCount: activePersons.filter((p) => p.gender === Gender.MALE).length,
    femaleCount: activePersons.filter((p) => p.gender === Gender.FEMALE).length,
    under10Count: activePersons.filter((p) => p.ageGroup === AgeGroup.UNDER_10).length,
    over10Count: activePersons.filter((p) => p.ageGroup === AgeGroup.OVER_10).length,
  }

  // --- funnel ---
  const onlinePersons = persons.filter((p) => p.createdById === PUBLIC_REGISTRATION_ACTOR)
  const onlineCame = onlinePersons.filter((p) => p.status === PersonStatus.ADMITTED || p.status === PersonStatus.EXITED).length
  const onlineNoShow = onlinePersons.filter((p) => p.status === PersonStatus.NO_SHOW).length
  const onlineTotal = onlineCame + onlineNoShow
  const funnel = {
    onlineRegistered: onlinePersons.length,
    onlineCame,
    onlineNoShow,
    conversionRate: onlineTotal > 0 ? Number(((onlineCame / onlineTotal) * 100).toFixed(1)) : 0,
    inPersonCount: persons.filter((p) => p.createdById !== PUBLIC_REGISTRATION_ACTOR && p.status !== PersonStatus.CANCELLED).length,
    cancelledCount: persons.filter((p) => p.status === PersonStatus.CANCELLED).length,
  }

  // --- presence ---
  const inCount = entries.filter((e) => e.direction === EntryDirection.IN).length
  const outCount = entries.filter((e) => e.direction === EntryDirection.OUT).length
  const tempExits = entries.filter((e) => e.direction === EntryDirection.OUT && e.exitType === ExitType.TEMPORARY)

  const tempExitDurationsHours: number[] = []
  for (const list of entriesByPerson.values()) {
    const sorted = [...list].sort((a, b) => a.enteredAt.getTime() - b.enteredAt.getTime())
    for (let i = 0; i < sorted.length; i++) {
      const e = sorted[i]
      if (e.direction !== EntryDirection.OUT || e.exitType !== ExitType.TEMPORARY) continue
      const next = sorted[i + 1]
      const returnAt = next?.direction === EntryDirection.IN ? next.enteredAt : closeAt
      tempExitDurationsHours.push((returnAt.getTime() - e.enteredAt.getTime()) / 3_600_000)
    }
  }
  const avgTempExitHours =
    tempExitDurationsHours.length > 0
      ? Number((tempExitDurationsHours.reduce((s, h) => s + h, 0) / tempExitDurationsHours.length).toFixed(1))
      : 0

  const presenceHours = [...presenceByPerson.values()].map((p) => p.totalHours).filter((h) => h > 0)
  const avgPresenceHours = presenceHours.length > 0 ? Number((presenceHours.reduce((s, h) => s + h, 0) / presenceHours.length).toFixed(1)) : 0

  // پیک هم‌زمان حاضرین: از EntryLog خام (IN=+1 / OUT=-1) به‌ترتیب زمان
  let running = 0
  let peakCount = 0
  let peakAt: Date | null = null
  for (const e of entries) {
    running += e.direction === EntryDirection.IN ? 1 : -1
    if (running > peakCount) {
      peakCount = running
      peakAt = e.enteredAt
    }
  }

  const stayBuckets = { halfDay: 0, oneDay: 0, multiDay: 0 }
  const distinctDaysHistogram: Record<number, number> = {}
  for (const p of presenceByPerson.values()) {
    if (p.totalHours <= 0) continue
    if (p.totalHours <= STAY_HALF_DAY_MAX_HOURS) stayBuckets.halfDay += 1
    else if (p.totalHours <= STAY_ONE_DAY_MAX_HOURS) stayBuckets.oneDay += 1
    else stayBuckets.multiDay += 1
    distinctDaysHistogram[p.distinctDays] = (distinctDaysHistogram[p.distinctDays] ?? 0) + 1
  }

  const presence = {
    inCount,
    outCount,
    tempExitCount: tempExits.length,
    avgTempExitHours,
    avgPresenceHours,
    peakCount,
    peakAt,
    stayBuckets,
    distinctDaysHistogram,
  }

  // --- traffic ---
  const byDay = new Map<string, { in: number; out: number }>()
  const byHour = new Array(24).fill(0)
  for (const e of entries) {
    const day = e.enteredAt.toISOString().slice(0, 10)
    const bucket = byDay.get(day) ?? { in: 0, out: 0 }
    if (e.direction === EntryDirection.IN) bucket.in += 1
    else bucket.out += 1
    byDay.set(day, bucket)
    byHour[e.enteredAt.getHours()] += 1
  }
  const traffic = {
    byDay: [...byDay.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, v]) => ({ date, ...v })),
    byHour: byHour.map((count, hour) => ({ hour, count })),
  }

  // --- meals ---
  const mealWindows = getMealWindows(event)
  const mealTotals: Record<'BREAKFAST' | 'LUNCH' | 'DINNER', number> = { BREAKFAST: 0, LUNCH: 0, DINNER: 0 }
  const dayStart = new Date(event.startDate)
  dayStart.setHours(0, 0, 0, 0)
  for (let cursor = new Date(dayStart); cursor.getTime() <= closeAt.getTime(); cursor.setDate(cursor.getDate() + 1)) {
    for (const w of mealWindows) {
      const windowStart = parseHHMM(w.start, cursor)
      const windowEnd = parseHHMM(w.end, cursor)
      let count = 0
      for (const p of presenceByPerson.values()) {
        if (overlapsWindow(p.intervals, windowStart, windowEnd)) count += 1
      }
      mealTotals[w.meal] += count
    }
  }
  const meals = {
    byMeal: mealTotals,
    total: mealTotals.BREAKFAST + mealTotals.LUNCH + mealTotals.DINNER,
  }

  // --- geo ---
  const provinceCounts = new Map<string, number>()
  const cityCounts = new Map<string, number>()
  for (const p of activePersons) {
    if (p.province) provinceCounts.set(p.province, (provinceCounts.get(p.province) ?? 0) + 1)
    if (p.city) cityCounts.set(p.city, (cityCounts.get(p.city) ?? 0) + 1)
  }
  const geo = {
    topProvinces: [...provinceCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([name, count]) => ({ name, count })),
    topCities: [...cityCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([name, count]) => ({ name, count })),
  }

  // --- deposits ---
  const deposits_ = {
    storedCount: deposits.filter((d) => d.status === DepositStatus.STORED).length,
    returnedCount: deposits.filter((d) => d.status === DepositStatus.RETURNED).length,
    itemsCount: deposits.reduce((sum, d) => sum + d.items.reduce((s, i) => s + i.quantity, 0), 0),
  }

  // --- vehicles ---
  const vehicles = {
    carCount: vehicleGroups.find((v) => v.type === 'CAR')?._count ?? 0,
    motorcycleCount: vehicleGroups.find((v) => v.type === 'MOTORCYCLE')?._count ?? 0,
  }

  // --- cards ---
  const cards = {
    assignedCount: cardGroups.find((c) => c.status === CardStatus.ASSIGNED)?._count ?? 0,
    lostCount: cardGroups.find((c) => c.status === CardStatus.LOST)?._count ?? 0,
    returnedCount: cardGroups.find((c) => c.status === CardStatus.RETURNED)?._count ?? 0,
  }

  // --- survey ---
  const eligibleForSurvey = persons.filter((p) => p.status === PersonStatus.ADMITTED || p.status === PersonStatus.EXITED).length
  const topicAverages = new Map<string, { sum: number; count: number }>()
  for (const r of surveyResponses) {
    for (const a of r.answers) {
      const bucket = topicAverages.get(a.topicId) ?? { sum: 0, count: 0 }
      bucket.sum += a.score
      bucket.count += 1
      topicAverages.set(a.topicId, bucket)
    }
  }
  const topicTitleById = new Map(surveyTopics.map((t) => [t.id, t.title]))
  const topicAvgList = [...topicAverages.entries()]
    .map(([topicId, v]) => ({ topicId, title: topicTitleById.get(topicId) ?? topicId, average: Number((v.sum / v.count).toFixed(2)) }))
    .sort((a, b) => b.average - a.average)

  const overallScores = surveyResponses.map((r) => r.overallScore).filter((s): s is number => s !== null)
  const npsScores = surveyResponses.map((r) => r.npsScore).filter((s): s is number => s !== null)
  const survey = {
    responseCount: surveyResponses.length,
    eligibleCount: eligibleForSurvey,
    participationRate: eligibleForSurvey > 0 ? Number(((surveyResponses.length / eligibleForSurvey) * 100).toFixed(1)) : 0,
    avgOverallScore: overallScores.length > 0 ? Number((overallScores.reduce((s, v) => s + v, 0) / overallScores.length).toFixed(2)) : 0,
    avgNpsScore: npsScores.length > 0 ? Number((npsScores.reduce((s, v) => s + v, 0) / npsScores.length).toFixed(2)) : 0,
    topTopics: topicAvgList.slice(0, 5),
    bottomTopics: [...topicAvgList].reverse().slice(0, 5),
  }

  // --- repeatGuests ---
  const nationalCodes = activePersons.map((p) => p.nationalCode).filter((nc): nc is string => !!nc)
  const repeatCount =
    nationalCodes.length > 0
      ? await db.person.count({
          where: {
            tenantId,
            personType: PersonType.GUEST,
            nationalCode: { in: nationalCodes },
            eventId: { in: siblingEvents.map((e) => e.id) },
          },
        })
      : 0
  const repeatGuests = { repeatCount }

  // --- issues (فقط مدیریتی؛ هرگز در خروجی اجتماعی) ---
  const issuesSection = {
    total: issues.length,
    openCount: issues.filter((i) => i.status === 'OPEN').length,
    items: issues,
  }

  return {
    event,
    sections: {
      overview,
      funnel,
      presence,
      traffic,
      meals,
      geo,
      deposits: deposits_,
      vehicles,
      cards,
      survey,
      repeatGuests,
      issues: issuesSection,
    } satisfies Record<ReportSectionId, unknown>,
  }
}

export async function saveReportSections(tenantId: string, eventId: string, sections: string[]) {
  await db.event.findFirstOrThrow({ where: { id: eventId, tenantId } })
  const filtered = sections.filter((s) => (REPORT_SECTION_IDS as readonly string[]).includes(s))
  return db.event.update({ where: { id: eventId }, data: { reportSections: filtered } })
}
