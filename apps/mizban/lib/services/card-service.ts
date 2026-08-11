import { db, CardStatus } from '@/lib/db'
import type { Prisma } from '@prisma/mizban-client'

type Tx = Prisma.TransactionClient

export class RangeFullError extends Error {
  constructor() {
    super('RANGE_FULL: بازه‌ی شماره کارت این دوره پر شده است')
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

    const updatedGroup = await tx.group.findFirst({
      where: { id: groupId, tenantId, eventId },
      include: { supervisor: { include: { card: true } }, members: { include: { card: true } } },
    })

    return { cards, group: updatedGroup }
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

    return tx.card.create({ data: { tenantId, eventId, number: freeNumber, personId } })
  })
}
