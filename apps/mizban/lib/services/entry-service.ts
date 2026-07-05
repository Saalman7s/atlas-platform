import { db, CardStatus, EntryDirection, ExitType, PresenceStatus } from '@/lib/db'
import { getMissedMeals } from '@/lib/services/meal-service'
import { exitPerson, exitGroup, exitGroupMembers, getGroupDetail } from '@/lib/services/group-service'

/**
 * بدون side-effect؛ بر اساس presenceStatus فعلی فرد تصمیم می‌گیرد اسکن بعدی باید ورود باشد یا
 * درخواست خروج (BR-13). UI/API قبل از فراخوانی registerEntry/registerTemporaryExit/
 * registerFullExitFromGate از این تابع استفاده می‌کند. برای EXIT_CHOICE، جزئیات کامل گروه
 * (برای فهرست انتخاب اعضا در دیالوگ خروج کامل) هم برگردانده می‌شود.
 */
export async function scanCard(tenantId: string, eventId: string, cardNumber: number) {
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

  if (card.person?.presenceStatus === PresenceStatus.INSIDE) {
    const group = await getGroupDetail(tenantId, eventId, card.person.groupId)
    return { action: 'EXIT_CHOICE' as const, person: card.person, card, group }
  }

  return { action: 'ENTRY' as const, person: card.person, card, group: null }
}

/**
 * BR-05/BR-13: کارت باید فعال (ASSIGNED) و متعلق به دوره‌ی جاری باشد. هر اسکن یک EntryLog جدید
 * می‌سازد بدون بررسی سابقه (ورود تکراری مجاز است). بعد از ثبت، presenceStatus فرد INSIDE می‌شود
 * و اگر او سرپرست گروه بود، اعضای بدون کارت همان گروه هم هم‌زمان INSIDE می‌شوند (§۳ سند).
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

  const entry = await db.$transaction(async (tx) => {
    const created = await tx.entryLog.create({
      data: {
        tenantId,
        eventId,
        cardId: card.id,
        cardNumber: card.number,
        personId: card.personId,
        operatorId,
        direction: EntryDirection.IN,
      },
    })

    if (card.personId) {
      await tx.person.update({
        where: { id: card.personId },
        data: { presenceStatus: PresenceStatus.INSIDE, expectedReturnAt: null },
      })
      if (card.person?.isSupervisor) {
        await tx.person.updateMany({
          where: { tenantId, eventId, groupId: card.person.groupId, card: null, id: { not: card.personId } },
          data: { presenceStatus: PresenceStatus.INSIDE, expectedReturnAt: null },
        })
      }
    }

    return created
  })

  return { entry, person: card.person }
}

/**
 * BR-13/BR-15: ثبت خروج موقت با ساعت بازگشت تخمینی؛ هشدار عدم‌رسیدن به وعده (missedMeals)
 * غیرمسدودکننده در پاسخ برمی‌گردد (مانع ثبت خروج نمی‌شود).
 */
export async function registerTemporaryExit(
  tenantId: string,
  eventId: string,
  operatorId: string,
  cardNumber: number,
  hoursUntilReturn: number
) {
  const card = await db.card.findFirst({
    where: { tenantId, eventId, number: cardNumber, status: CardStatus.ASSIGNED },
    include: {
      person: { include: { group: { select: { code: true } } } },
      event: true,
    },
  })
  if (!card) throw new Error('NOT_FOUND: شماره کارت نامعتبر یا متعلق به دوره‌ی جاری نیست')

  const now = new Date()
  const expectedReturnAt = new Date(now.getTime() + hoursUntilReturn * 60 * 60 * 1000)

  const entry = await db.$transaction(async (tx) => {
    const created = await tx.entryLog.create({
      data: {
        tenantId,
        eventId,
        cardId: card.id,
        cardNumber: card.number,
        personId: card.personId,
        operatorId,
        direction: EntryDirection.OUT,
        exitType: ExitType.TEMPORARY,
        expectedReturnAt,
      },
    })

    if (card.personId) {
      await tx.person.update({
        where: { id: card.personId },
        data: { presenceStatus: PresenceStatus.TEMP_OUT, expectedReturnAt },
      })
      if (card.person?.isSupervisor) {
        await tx.person.updateMany({
          where: { tenantId, eventId, groupId: card.person.groupId, card: null, id: { not: card.personId } },
          data: { presenceStatus: PresenceStatus.TEMP_OUT, expectedReturnAt },
        })
      }
    }

    return created
  })

  const missedMeals = getMissedMeals(card.event, now, expectedReturnAt)

  return { entry, person: card.person, missedMeals }
}

export type FullExitScope = 'PERSON' | 'GROUP' | 'MEMBERS'

/**
 * BR-14: خروج کامل از همان دیالوگ گیت — یک EntryLog(direction=OUT, exitType=FULL) برای فرد
 * اسکن‌شده (رد امنیتی/تردد) ثبت می‌شود، سپس بسته به scope یکی از سه تابع خروج در group-service
 * صدا زده می‌شود (که خودشان کارت‌های مرتبط را RETURNED می‌کنند).
 */
export async function registerFullExitFromGate(
  tenantId: string,
  eventId: string,
  operatorId: string,
  cardNumber: number,
  scope: FullExitScope,
  memberPersonIds?: string[]
) {
  const card = await db.card.findFirst({
    where: { tenantId, eventId, number: cardNumber, status: CardStatus.ASSIGNED },
    include: { person: true },
  })
  if (!card) throw new Error('NOT_FOUND: شماره کارت نامعتبر یا متعلق به دوره‌ی جاری نیست')
  if (!card.person) throw new Error('NOT_FOUND: این کارت به فردی متصل نیست')

  await db.entryLog.create({
    data: {
      tenantId,
      eventId,
      cardId: card.id,
      cardNumber: card.number,
      personId: card.personId,
      operatorId,
      direction: EntryDirection.OUT,
      exitType: ExitType.FULL,
    },
  })

  if (scope === 'PERSON') {
    return { group: null, person: await exitPerson(tenantId, eventId, card.person.id) }
  }
  if (scope === 'GROUP') {
    return { group: await exitGroup(tenantId, eventId, card.person.groupId), person: null }
  }
  return {
    group: await exitGroupMembers(tenantId, eventId, card.person.groupId, memberPersonIds ?? []),
    person: null,
  }
}
