import { db, CardStatus } from '@/lib/db'

/**
 * BR-05: کارت باید فعال (ASSIGNED) و متعلق به دوره‌ی جاری باشد؛ ورود تکراری مجاز است و خطا نمی‌دهد
 * (هر تایپ/اسکن یک EntryLog جدید می‌سازد، بدون بررسی سابقه‌ی ورود).
 */
export async function registerEntry(
  tenantId: string,
  eventId: string,
  operatorId: string,
  cardNumber: number
) {
  const card = await db.card.findFirst({
    where: { tenantId, eventId, number: cardNumber, status: CardStatus.ASSIGNED },
    include: {
      person: {
        include: {
          group: { select: { code: true } },
        },
      },
    },
  })
  if (!card) throw new Error('NOT_FOUND: شماره کارت نامعتبر یا متعلق به دوره‌ی جاری نیست')

  const entry = await db.entryLog.create({
    data: {
      tenantId,
      eventId,
      cardId: card.id,
      cardNumber: card.number,
      personId: card.personId,
      operatorId,
    },
  })

  return { entry, person: card.person }
}
