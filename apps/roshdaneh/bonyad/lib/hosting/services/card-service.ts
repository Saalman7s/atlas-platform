import { db, CardStatus, PersonStatus, PresenceStatus } from '@/bonyad/lib/hosting/db'
import type { Prisma } from '@prisma/bonyad-roshd-client'

type Tx = Prisma.TransactionClient

/**
 * صدور کارت جدید ممکن است به فردی برسد که قبلاً خروج کامل داشته (status=EXITED، کارتش
 * RETURNED شده) — مثلاً میهمان/خادمی که دوباره برمی‌گردد و کارت جدید می‌گیرد. اگر status را
 * ADMITTED برنگردانیم، ثبت تردد بعدی در گیت رد می‌شود («وضعیت این فرد «خارج شده» است»)
 * با اینکه او الان یک کارت معتبر در دست دارد.
 */
async function reactivateExitedPersons(tx: Tx, personIds: string[]) {
  if (personIds.length === 0) return
  await tx.person.updateMany({
    where: { id: { in: personIds }, status: PersonStatus.EXITED },
    data: {
      status: PersonStatus.ADMITTED,
      exitedAt: null,
      presenceStatus: PresenceStatus.NOT_ENTERED,
      expectedReturnAt: null,
    },
  })
}

export class RangeFullError extends Error {
  constructor() {
    super('RANGE_FULL: بازه‌ی شماره کارت این دوره پر شده است')
  }
}

export class CardInUseError extends Error {
  constructor(public readonly holderName: string) {
    super(`CARD_IN_USE: این کارت مال ${holderName} است و قابل تخصیص نیست؛ در صورت نیاز ابتدا او را خارج کنید.`)
  }
}

/**
 * BR-04: کوچک‌ترین شماره‌های آزاد در بازه‌ی [cardStart..cardEnd] دوره را برمی‌گرداند.
 * اگر تعداد کافی شماره‌ی آزاد نبود، آرایه‌ای کوتاه‌تر از count برمی‌گرداند.
 */
async function findFreeCardNumbers(
  tx: Tx,
  tenantId: string,
  eventId: string,
  cardStart: number,
  cardEnd: number,
  count: number
): Promise<number[]> {
  const used = await tx.card.findMany({
    where: { tenantId, eventId, number: { gte: cardStart, lte: cardEnd } },
    select: { number: true },
  })
  const usedSet = new Set(used.map((c) => c.number))
  const free: number[] = []
  for (let n = cardStart; n <= cardEnd && free.length < count; n++) {
    if (!usedSet.has(n)) free.push(n)
  }
  return free
}

/**
 * صدور کارت برای سرپرست و همه‌ی اعضای گروه که بالای ۱۰ سال‌اند و هنوز کارت فعال ندارند (BR-03).
 * اتمیک: اگر شماره‌ی آزاد به‌اندازه‌ی کافی در بازه نبود، کل عملیات لغو می‌شود (RangeFullError).
 */
export async function assignCardsForGroup(tenantId: string, eventId: string, groupId: string) {
  return db.$transaction(async (tx) => {
    const event = await tx.event.findFirst({ where: { id: eventId, tenantId } })
    if (!event) throw new Error('NOT_FOUND: دوره یافت نشد')

    const group = await tx.group.findFirst({
      where: { id: groupId, tenantId, eventId },
      include: { supervisor: { include: { card: true } }, members: { include: { card: true } } },
    })
    if (!group) throw new Error('NOT_FOUND: گروه یافت نشد')

    const candidates = [group.supervisor, ...group.members].filter(
      (p): p is NonNullable<typeof p> => !!p && p.ageGroup === 'OVER_10' && !p.card
    )
    // سرپرست هم در members است؛ حذف تکراری
    const uniqueCandidates = [...new Map(candidates.map((p) => [p.id, p])).values()]

    if (uniqueCandidates.length === 0) return { cards: [], group }

    const freeNumbers = await findFreeCardNumbers(
      tx,
      tenantId,
      eventId,
      event.cardStart,
      event.cardEnd,
      uniqueCandidates.length
    )
    if (freeNumbers.length < uniqueCandidates.length) throw new RangeFullError()

    const cards = []
    for (let i = 0; i < uniqueCandidates.length; i++) {
      const card = await tx.card.create({
        data: {
          tenantId,
          eventId,
          number: freeNumbers[i],
          personId: uniqueCandidates[i].id,
        },
      })
      cards.push(card)
    }

    await reactivateExitedPersons(tx, uniqueCandidates.map((p) => p.id))

    const updatedGroup = await tx.group.findFirst({
      where: { id: groupId, tenantId, eventId },
      include: { supervisor: { include: { card: true } }, members: { include: { card: true } } },
    })

    return { cards, group: updatedGroup }
  })
}

/**
 * صدور دستی: اپراتور شماره‌ی کارت فیزیکی روی‌میز را وارد می‌کند (به‌جای کوچک‌ترین شماره‌ی
 * آزاد خودکار). برای استفاده از کارت‌های برگشتی/گم‌شده‌ی پراکنده که شماره‌شان لزوماً
 * کوچک‌ترین آزاد نیست.
 */
export async function assignManualCard(
  tenantId: string,
  eventId: string,
  personId: string,
  cardNumber: number
) {
  return db.$transaction(async (tx) => {
    const event = await tx.event.findFirst({ where: { id: eventId, tenantId } })
    if (!event) throw new Error('NOT_FOUND: دوره یافت نشد')

    const person = await tx.person.findFirst({
      where: { id: personId, tenantId, eventId },
      include: { card: true },
    })
    if (!person) throw new Error('NOT_FOUND: فرد یافت نشد')
    if (person.card) throw new Error('این فرد قبلاً کارت دارد')

    if (cardNumber < event.cardStart || cardNumber > event.cardEnd) {
      throw new Error('NOT_FOUND: این شماره در بازه‌ی کارت این دوره نیست')
    }

    const existing = await tx.card.findUnique({
      where: { eventId_number: { eventId, number: cardNumber } },
      include: { person: true },
    })

    if (existing && existing.status === CardStatus.ASSIGNED) {
      const holder = existing.person
      const holderName = holder ? `${holder.firstName} ${holder.lastName}` : 'فرد دیگری'
      throw new CardInUseError(holderName)
    }

    const card = existing
      ? await tx.card.update({
          where: { id: existing.id },
          data: { personId, status: CardStatus.ASSIGNED, assignedAt: new Date(), returnedAt: null },
        })
      : await tx.card.create({
          data: { tenantId, eventId, number: cardNumber, personId },
        })

    await reactivateExitedPersons(tx, [personId])

    return card
  })
}

/**
 * علامت‌گذاری کارت فعلی فرد به LOST و تخصیص شماره‌ی جدید از بازه‌ی آزاد.
 */
export async function reassignLostCard(tenantId: string, eventId: string, personId: string) {
  return db.$transaction(async (tx) => {
    const event = await tx.event.findFirst({ where: { id: eventId, tenantId } })
    if (!event) throw new Error('NOT_FOUND: دوره یافت نشد')

    const person = await tx.person.findFirst({
      where: { id: personId, tenantId, eventId },
      include: { card: true },
    })
    if (!person) throw new Error('NOT_FOUND: فرد یافت نشد')
    if (!person.card || person.card.status !== CardStatus.ASSIGNED) {
      throw new Error('NOT_FOUND: کارت فعالی برای این فرد یافت نشد')
    }

    await tx.card.update({
      where: { id: person.card.id },
      data: { status: CardStatus.LOST, personId: null },
    })

    const [rangeStart, rangeEnd] = personCardRange(event, person.personType)
    const [freeNumber] = await findFreeCardNumbers(tx, tenantId, eventId, rangeStart, rangeEnd, 1)
    if (!freeNumber) throw new RangeFullError()

    const newCard = await tx.card.create({
      data: { tenantId, eventId, number: freeNumber, personId },
    })

    return newCard
  })
}

function personCardRange(
  event: { cardStart: number; cardEnd: number; khademCardStart: number | null; khademCardEnd: number | null },
  personType: string
): [number, number] {
  if (personType !== 'KHADEM') return [event.cardStart, event.cardEnd]
  if (event.khademCardStart == null || event.khademCardEnd == null) {
    throw new Error('NOT_FOUND: بازه‌ی شماره کارت خادمان برای این دوره تنظیم نشده است')
  }
  return [event.khademCardStart, event.khademCardEnd]
}

/**
 * صدور کارت برای یک خادم (کارت‌گذاری منفرد، برخلاف صدور گروهی میهمانان) — از بازه‌ی جدای
 * خادمان (event.khademCardStart..khademCardEnd) استفاده می‌کند.
 */
export async function issueKhademCard(tenantId: string, eventId: string, personId: string) {
  return db.$transaction(async (tx) => {
    const event = await tx.event.findFirst({ where: { id: eventId, tenantId } })
    if (!event) throw new Error('NOT_FOUND: دوره یافت نشد')

    const person = await tx.person.findFirst({
      where: { id: personId, tenantId, eventId, personType: 'KHADEM' },
      include: { card: true },
    })
    if (!person) throw new Error('NOT_FOUND: خادم یافت نشد')
    if (person.card) throw new Error('این خادم قبلاً کارت دارد')

    const [rangeStart, rangeEnd] = personCardRange(event, person.personType)
    const [freeNumber] = await findFreeCardNumbers(tx, tenantId, eventId, rangeStart, rangeEnd, 1)
    if (!freeNumber) throw new RangeFullError()

    const card = await tx.card.create({ data: { tenantId, eventId, number: freeNumber, personId } })
    await reactivateExitedPersons(tx, [personId])
    return card
  })
}
