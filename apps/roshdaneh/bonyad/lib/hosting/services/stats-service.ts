import { db, CardStatus, Gender, AgeGroup, PersonStatus, PresenceStatus, EntryDirection, PersonType } from '@/bonyad/lib/hosting/db'
import { getMealWindows, parseHHMM, isGroupPresentForMeal, eachDay, type MealSlotName, type MealName } from '@/bonyad/lib/hosting/services/meal-service'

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
    db.person.count({ where: { tenantId, eventId, personType: PersonType.GUEST, status: { not: PersonStatus.CANCELLED } } }),
    db.person.groupBy({ by: ['gender'], where: { tenantId, eventId, personType: PersonType.GUEST, status: { not: PersonStatus.CANCELLED } }, _count: true }),
    db.person.groupBy({ by: ['ageGroup'], where: { tenantId, eventId, personType: PersonType.GUEST, status: { not: PersonStatus.CANCELLED } }, _count: true }),
    db.person.groupBy({ by: ['gender'], where: { tenantId, eventId, personType: PersonType.GUEST, status: PersonStatus.ADMITTED }, _count: true }),
    db.person.groupBy({ by: ['ageGroup'], where: { tenantId, eventId, personType: PersonType.GUEST, status: PersonStatus.ADMITTED }, _count: true }),
    db.person.groupBy({ by: ['status'], where: { tenantId, eventId, personType: PersonType.GUEST }, _count: true }),
    db.person.groupBy({
      by: ['presenceStatus'],
      where: { tenantId, eventId, personType: PersonType.GUEST, status: PersonStatus.ADMITTED },
      _count: true,
    }),
    db.card.count({ where: { tenantId, eventId, status: CardStatus.ASSIGNED, person: { personType: PersonType.GUEST } } }),
    db.entryLog.count({ where: { tenantId, eventId, enteredAt: { gte: todayStart }, person: { personType: PersonType.GUEST } } }),
    db.entryLog.count({ where: { tenantId, eventId, person: { personType: PersonType.GUEST } } }),
    db.entryLog.findMany({ where: { tenantId, eventId, personId: { not: null }, person: { personType: PersonType.GUEST } }, distinct: ['personId'], select: { personId: true } }),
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
    tentativeCount: byStatus.find((s) => s.status === PersonStatus.TENTATIVE)?._count ?? 0,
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

export type GenderCapacityStatus = { used: number; capacity: number | null; isFull: boolean }
export type CapacityStatus = { male: GenderCapacityStatus; female: GenderCapacityStatus }

/**
 * ظرفیت مکان به تفکیک جنسیت برای یک دوره. capacity از TenantSettings می‌آید (تنها منبع حقیقت،
 * نه Event)؛ null یعنی بدون سقف. used = میهمانانی که الان واقعاً جا نگه داشته‌اند
 * (REGISTERED/ADMITTED)؛ با انصراف (NO_SHOW)، لغو (CANCELLED)، خروج کامل (EXITED) یا هنوز
 * قطعی‌نشدن (TENTATIVE) جایشان بلافاصله آزاد می‌شود — چون گروه‌های بعدی می‌توانند همان جا را
 * در بازه‌ی دیگری از همین دوره استفاده کنند (بازه‌ی ورود/خروج اعلامیِ گروه).
 */
export async function getCapacityStatus(tenantId: string, eventId: string): Promise<CapacityStatus> {
  const [settings, counts] = await Promise.all([
    db.tenantSettings.findUnique({ where: { tenantId }, select: { maleCapacity: true, femaleCapacity: true } }),
    db.person.groupBy({
      by: ['gender'],
      where: {
        tenantId,
        eventId,
        personType: PersonType.GUEST,
        status: { in: [PersonStatus.REGISTERED, PersonStatus.ADMITTED] },
      },
      _count: true,
    }),
  ])

  const maleUsed = counts.find((c) => c.gender === Gender.MALE)?._count ?? 0
  const femaleUsed = counts.find((c) => c.gender === Gender.FEMALE)?._count ?? 0
  const maleCapacity = settings?.maleCapacity ?? null
  const femaleCapacity = settings?.femaleCapacity ?? null

  return {
    male: { used: maleUsed, capacity: maleCapacity, isFull: maleCapacity != null && maleUsed >= maleCapacity },
    female: { used: femaleUsed, capacity: femaleCapacity, isFull: femaleCapacity != null && femaleUsed >= femaleCapacity },
  }
}

/**
 * قبل از ثبت‌نام/افزودن عضو صدا زده می‌شود. `additions` تعداد نفراتی است که قرار است اضافه شوند.
 * برای ویرایش یک ثبت‌نام موجود (بازسازی کامل اعضا)، excludeGroupId باید شناسه‌ی همان گروه باشد
 * تا نفراتِ فعلیِ خودِ گروه از used کم شوند و رد نادرست (به‌خاطر شمردن دوباره‌ی خودشان) رخ ندهد.
 */
export async function assertCapacityAvailable(
  tenantId: string,
  eventId: string,
  additions: { male: number; female: number },
  excludeGroupId?: string
) {
  const status = await getCapacityStatus(tenantId, eventId)
  let maleUsed = status.male.used
  let femaleUsed = status.female.used

  if (excludeGroupId) {
    const existing = await db.person.groupBy({
      by: ['gender'],
      where: {
        tenantId,
        eventId,
        groupId: excludeGroupId,
        personType: PersonType.GUEST,
        status: { in: [PersonStatus.REGISTERED, PersonStatus.ADMITTED] },
      },
      _count: true,
    })
    maleUsed -= existing.find((c) => c.gender === Gender.MALE)?._count ?? 0
    femaleUsed -= existing.find((c) => c.gender === Gender.FEMALE)?._count ?? 0
  }

  if (additions.male > 0 && status.male.capacity != null && maleUsed + additions.male > status.male.capacity) {
    throw new Error('ظرفیت آقایان تکمیل شده، امکان ثبت‌نام برای این نفرات نیست')
  }
  if (additions.female > 0 && status.female.capacity != null && femaleUsed + additions.female > status.female.capacity) {
    throw new Error('ظرفیت خانم‌ها تکمیل شده، امکان ثبت‌نام برای این نفرات نیست')
  }
}

export type MealCountBucket = { male: number; female: number; total: number }

export type MealCountDayStats = { date: string; meals: Record<MealName, MealCountBucket> }

/**
 * آمار روزانه‌ی «واقعیِ» حضور در هر وعده (بر اساس تردد ثبت‌شده در گیت، نه اعلامِ ثبت‌نام) — برای
 * برنامه‌ریزی آشپزخانه. presenceStatus/expectedReturnAt فقط وضعیت لحظه‌ی حاضر را نگه می‌دارند و
 * برای روزهای گذشته کارایی ندارند؛ پس برای هر روزِ بازه‌ی دوره، حضورِ تاریخی از روی EntryLog
 * بازسازی می‌شود. افرادی که بعداً EXITED شده‌اند هم لحاظ می‌شوند چون ممکن است در روزهای قبل از
 * خروج نهایی حاضر بوده باشند.
 */
export async function getMealCountsByDay(tenantId: string, eventId: string): Promise<MealCountDayStats[]> {
  const event = await db.event.findFirstOrThrow({ where: { id: eventId, tenantId } })
  const persons = await db.person.findMany({
    where: { tenantId, eventId, personType: PersonType.GUEST, status: { in: [PersonStatus.ADMITTED, PersonStatus.EXITED] } },
    select: { id: true, gender: true },
  })

  const entries = await db.entryLog.findMany({
    where: { tenantId, eventId, personId: { in: persons.map((p) => p.id) } },
    select: { personId: true, enteredAt: true, direction: true },
    orderBy: { enteredAt: 'asc' },
  })

  // برای هر فرد، تاریخچه‌ی ورود/خروج به‌ترتیب زمانی (برای تعیین حضور در یک لحظه‌ی تاریخی مشخص).
  const entriesByPerson = new Map<string, { enteredAt: Date; direction: EntryDirection }[]>()
  for (const e of entries) {
    if (!e.personId) continue
    const list = entriesByPerson.get(e.personId)
    if (list) list.push(e)
    else entriesByPerson.set(e.personId, [e])
  }

  /** آیا فرد در لحظه‌ی `at` داخل مجموعه بوده؟ آخرین تردد قبل یا هم‌زمان با `at` را می‌یابد. */
  function isPresentAt(personId: string, at: Date): boolean {
    const list = entriesByPerson.get(personId)
    if (!list) return false
    let last: EntryDirection | null = null
    for (const e of list) {
      if (e.enteredAt.getTime() > at.getTime()) break
      last = e.direction
    }
    return last === EntryDirection.IN
  }

  const days = eachDay(event.startDate, event.endDate)
  const windows = getMealWindows(event)

  return days.map((day) => {
    const dayResult: MealCountDayStats = {
      date: day.toISOString().slice(0, 10),
      meals: {
        BREAKFAST: { male: 0, female: 0, total: 0 },
        LUNCH: { male: 0, female: 0, total: 0 },
        DINNER: { male: 0, female: 0, total: 0 },
      },
    }

    for (const w of windows) {
      const windowEnd = parseHHMM(w.end, day)
      for (const person of persons) {
        if (!isPresentAt(person.id, windowEnd)) continue
        dayResult.meals[w.meal].total += 1
        if (person.gender === Gender.MALE) dayResult.meals[w.meal].male += 1
        else dayResult.meals[w.meal].female += 1
      }
    }

    return dayResult
  })
}

export type PlannedGroupInfo = { groupId: string; code: number; supervisorName: string; personCount: number }
export type PlannedMealBucket = { count: number; groups: PlannedGroupInfo[] }
export type PlannedDayStats = { date: string; meals: Record<'BREAKFAST' | 'LUNCH' | 'DINNER', PlannedMealBucket> }

/**
 * آمار حضور «اعلامی» (نه واقعیِ گیت) بر اساس بازه‌ی ورود/خروجِ هر گروه — برای برنامه‌ریزی آشپزخانه
 * و آمار روزانه، پیش از این‌که خودِ افراد واقعاً وارد شوند. فقط گروه‌هایی که بازه‌ی ورود/خروج ثبت
 * کرده‌اند (عمدتاً از فرم ثبت‌نام آنلاین) در این آمار حساب می‌شوند.
 */
export async function getPlannedAttendance(tenantId: string, eventId: string): Promise<PlannedDayStats[]> {
  const event = await db.event.findFirstOrThrow({ where: { id: eventId, tenantId } })
  const groups = await db.group.findMany({
    where: {
      tenantId,
      eventId,
      entryDate: { not: null },
      entrySlot: { not: null },
      exitDate: { not: null },
      exitSlot: { not: null },
    },
    include: {
      supervisor: { select: { firstName: true, lastName: true } },
      members: {
        where: { status: { notIn: [PersonStatus.CANCELLED, PersonStatus.NO_SHOW] } },
        select: { id: true },
      },
    },
  })

  const days = eachDay(event.startDate, event.endDate)
  const meals: Array<'BREAKFAST' | 'LUNCH' | 'DINNER'> = ['BREAKFAST', 'LUNCH', 'DINNER']

  return days.map((day) => {
    const dayResult: PlannedDayStats = {
      date: day.toISOString().slice(0, 10),
      meals: {
        BREAKFAST: { count: 0, groups: [] },
        LUNCH: { count: 0, groups: [] },
        DINNER: { count: 0, groups: [] },
      },
    }

    for (const group of groups) {
      const window = {
        entryDate: group.entryDate!,
        entrySlot: group.entrySlot! as MealSlotName,
        exitDate: group.exitDate!,
        exitSlot: group.exitSlot! as MealSlotName,
      }
      const personCount = group.members.length
      if (personCount === 0 || !group.supervisor) continue

      for (const meal of meals) {
        if (!isGroupPresentForMeal(window, day, meal)) continue
        dayResult.meals[meal].count += personCount
        dayResult.meals[meal].groups.push({
          groupId: group.id,
          code: group.code,
          supervisorName: `${group.supervisor.firstName} ${group.supervisor.lastName}`,
          personCount,
        })
      }
    }

    return dayResult
  })
}

const PERSON_SORT_FIELDS = ['createdAt', 'exitedAt', 'nationalCode', 'mobile', 'gender', 'ageGroup', 'status', 'name', 'group', 'card'] as const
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

/** «ثبت‌نامی»: افرادی که هنوز پذیرش نشده‌اند (قطعی/مردد/منصرف) — یک گزینه‌ی ترکیبی در فیلتر «وضعیت». */
const REGISTRATION_STATUSES = [PersonStatus.REGISTERED, PersonStatus.TENTATIVE, PersonStatus.NO_SHOW]

/** eventId=undefined یعنی افراد همه‌ی دوره‌های این tenant (بدون محدودیت به یک دوره). */
export async function listPersons(
  tenantId: string,
  eventId: string | undefined,
  params: {
    search?: string
    /** 'REGISTRATION' = هر سه‌ی قطعی/مردد/منصرف با هم (گزینه‌ی ترکیبی فیلتر وضعیت) */
    status?: PersonStatus | 'REGISTRATION'
    /** فیلتر دقیق‌تر وضعیت ثبت‌نام (قطعی/مردد/منصرف) — مستقل از status */
    registrationStatus?: typeof PersonStatus.REGISTERED | typeof PersonStatus.TENTATIVE | typeof PersonStatus.NO_SHOW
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
  const { search, status, registrationStatus, gender, ageGroup, hasCard, isSupervisor, presenceStatus, sortBy = 'createdAt', sortOrder = 'desc', page, pageSize } = params
  const cardNumberFilter = search && /^\d+$/.test(search) && search.length <= 9 ? Number(search) : undefined

  const statusWhere = registrationStatus
    ? registrationStatus
    : status === 'REGISTRATION'
      ? { in: REGISTRATION_STATUSES }
      : status
        ? status
        : undefined

  const where = {
    tenantId,
    personType: PersonType.GUEST,
    ...(eventId ? { eventId } : {}),
    ...(statusWhere !== undefined ? { status: statusWhere } : {}),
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
      include: {
        group: {
          select: {
            id: true,
            code: true,
            event: { select: { id: true, name: true } },
            entryDate: true,
            entrySlot: true,
            exitDate: true,
            exitSlot: true,
          },
        },
        card: { select: { number: true, status: true } },
      },
      orderBy: buildPersonOrderBy(sortBy, sortOrder),
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    db.person.count({ where }),
  ])

  return { items, total }
}
