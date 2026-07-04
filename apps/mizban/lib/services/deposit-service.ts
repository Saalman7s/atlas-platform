import { db, DepositStatus } from '@/lib/db'
import type { CreateDepositValues } from '@/lib/validations/deposit'

/**
 * سپارنده اختیاری می‌تواند با شماره کارت تردد/کد ملی/موبایل به Person موجود در همین دوره لینک شود
 * (فقط برای نمایش بهتر در گزارش‌ها؛ اگر پیدا نشد قبض بدون لینک ثبت می‌شود، BR-06 محدودیتی نمی‌گذارد).
 */
async function findLinkedPersonId(
  tenantId: string,
  eventId: string,
  data: Pick<CreateDepositValues, 'cardNumber' | 'depositorNc' | 'phone'>
): Promise<string | null> {
  if (data.cardNumber) {
    const card = await db.card.findFirst({
      where: { tenantId, eventId, number: Number(data.cardNumber) },
      select: { personId: true },
    })
    if (card?.personId) return card.personId
  }
  if (data.depositorNc) {
    const person = await db.person.findFirst({
      where: { tenantId, eventId, nationalCode: data.depositorNc },
      select: { id: true },
    })
    if (person) return person.id
  }
  if (data.phone) {
    const person = await db.person.findFirst({
      where: { tenantId, eventId, mobile: data.phone },
      select: { id: true },
    })
    if (person) return person.id
  }
  return null
}

/**
 * BR-06: هر امانت یک قبض شماره‌دار (receiptNumber متوالی در دوره) با یک یا چند قلم.
 */
export async function createDeposit(
  tenantId: string,
  eventId: string,
  storedById: string,
  data: CreateDepositValues
) {
  const personId = await findLinkedPersonId(tenantId, eventId, data)

  return db.$transaction(async (tx) => {
    const last = await tx.deposit.findFirst({
      where: { tenantId, eventId },
      orderBy: { receiptNumber: 'desc' },
      select: { receiptNumber: true },
    })
    const receiptNumber = (last?.receiptNumber ?? 0) + 1

    const deposit = await tx.deposit.create({
      data: {
        tenantId,
        eventId,
        receiptNumber,
        depositorName: data.depositorName,
        depositorNc: data.depositorNc || null,
        cardNumber: data.cardNumber ? Number(data.cardNumber) : null,
        phone: data.phone || null,
        note: data.note || null,
        personId,
        storedById,
        items: {
          create: data.items.map((item) => ({
            title: item.title,
            quantity: item.quantity,
            note: item.note || null,
          })),
        },
      },
      include: { items: true },
    })

    return deposit
  })
}

export async function getDepositWithItems(tenantId: string, id: string) {
  return db.deposit.findFirst({
    where: { id, tenantId },
    include: { items: true, event: { select: { name: true } } },
  })
}

/**
 * جست‌وجوی قبض‌های STORED با شماره قبض/شماره کارت/کد ملی/موبایل سپارنده (F2-2).
 * یک سپارنده می‌تواند چند قبض فعال داشته باشد؛ همه‌ی موارد منطبق برگردانده می‌شود.
 */
export async function searchStoredDeposits(tenantId: string, eventId: string, query: string) {
  const isNumeric = /^\d+$/.test(query)

  return db.deposit.findMany({
    where: {
      tenantId,
      eventId,
      status: 'STORED',
      OR: [
        ...(isNumeric ? [{ receiptNumber: Number(query) }, { cardNumber: Number(query) }] : []),
        { depositorNc: query },
        { phone: query },
      ],
    },
    include: { items: true },
    orderBy: { storedAt: 'asc' },
  })
}

export class DepositNotFoundError extends Error {}
export class DepositAlreadyReturnedError extends Error {}

/**
 * BR-06: بازگشت همیشه کامل است؛ تحویل جزئی نداریم.
 */
export async function returnDeposit(tenantId: string, eventId: string, id: string, returnedById: string) {
  const deposit = await db.deposit.findFirst({ where: { id, tenantId, eventId } })
  if (!deposit) throw new DepositNotFoundError('قبض امانت یافت نشد')
  if (deposit.status !== 'STORED') throw new DepositAlreadyReturnedError('این قبض قبلاً بازگشت داده شده است')

  return db.deposit.update({
    where: { id },
    data: { status: 'RETURNED', returnedAt: new Date(), returnedById },
    include: { items: true },
  })
}

/**
 * فهرست قبض‌های امانت با فیلتر وضعیت (F2-3)، برای DataGrid.
 */
export async function listDeposits(
  tenantId: string,
  eventId: string,
  params: { status?: DepositStatus; page: number; pageSize: number }
) {
  const { status, page, pageSize } = params
  const where = { tenantId, eventId, ...(status ? { status } : {}) }

  const [items, total] = await Promise.all([
    db.deposit.findMany({
      where,
      include: { items: true },
      orderBy: { storedAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    db.deposit.count({ where }),
  ])

  return { items, total }
}
