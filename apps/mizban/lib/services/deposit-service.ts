import { db } from '@/lib/db'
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
