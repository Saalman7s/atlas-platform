import { db, EventStatus, PersonStatus } from '@/lib/db'
import type { CreateEventValues, UpdateEventValues } from '@/lib/validations/event'

export async function listEvents(tenantId: string) {
  return db.event.findMany({
    where: { tenantId },
    orderBy: { createdAt: 'desc' },
  })
}

export async function getActiveEvent(tenantId: string) {
  return db.event.findFirst({
    where: { tenantId, status: EventStatus.ACTIVE },
  })
}

export async function getEventOrThrow(tenantId: string, id: string) {
  const event = await db.event.findFirst({ where: { id, tenantId } })
  if (!event) throw new Error('NOT_FOUND: دوره یافت نشد')
  return event
}

export async function createEvent(tenantId: string, data: CreateEventValues) {
  const settings = await db.tenantSettings.findUnique({ where: { tenantId } })
  const cardStart = data.cardStart ?? settings?.defaultCardStart ?? 100
  const cardCount = data.cardCount ?? settings?.defaultCardCount ?? 500

  return db.event.create({
    data: {
      tenantId,
      name: data.name,
      startDate: new Date(data.startDate),
      endDate: new Date(data.endDate),
      cardStart,
      cardEnd: cardStart + cardCount - 1,
      status: EventStatus.DRAFT,
    },
  })
}

export async function updateEvent(tenantId: string, id: string, data: UpdateEventValues) {
  await getEventOrThrow(tenantId, id)
  return db.event.update({
    where: { id },
    data: {
      name: data.name,
      startDate: new Date(data.startDate),
      endDate: new Date(data.endDate),
      cardStart: data.cardStart,
      cardEnd: data.cardStart + data.cardCount - 1,
    },
  })
}

/**
 * BR-07: در هر لحظه فقط یک دوره‌ی ACTIVE برای هر مستأجر مجاز است.
 * دوره‌های ACTIVE دیگر همان مستأجر به CLOSED تغییر می‌کنند؛ DRAFT دست‌نخورده می‌ماند.
 */
export async function activateEvent(tenantId: string, id: string) {
  await getEventOrThrow(tenantId, id)

  return db.$transaction(async (tx) => {
    const closing = await tx.event.findMany({
      where: { tenantId, status: EventStatus.ACTIVE, NOT: { id } },
      select: { id: true },
    })
    if (closing.length > 0) {
      await tx.event.updateMany({
        where: { id: { in: closing.map((e) => e.id) } },
        data: { status: EventStatus.CLOSED },
      })
      // BR-11: میهمانانی که ثبت‌نام آنلاین کرده ولی پذیرش نشده‌اند، هنگام بسته‌شدن دوره «انصراف از حضور» می‌شوند.
      await tx.person.updateMany({
        where: { tenantId, eventId: { in: closing.map((e) => e.id) }, status: PersonStatus.REGISTERED },
        data: { status: PersonStatus.NO_SHOW },
      })
    }
    return tx.event.update({
      where: { id },
      data: { status: EventStatus.ACTIVE },
    })
  })
}

export async function closeEvent(tenantId: string, id: string) {
  await getEventOrThrow(tenantId, id)

  return db.$transaction(async (tx) => {
    const event = await tx.event.update({ where: { id }, data: { status: EventStatus.CLOSED } })
    // BR-11: میهمانانی که ثبت‌نام آنلاین کرده ولی پذیرش نشده‌اند، هنگام بسته‌شدن دوره «انصراف از حضور» می‌شوند.
    await tx.person.updateMany({
      where: { tenantId, eventId: id, status: PersonStatus.REGISTERED },
      data: { status: PersonStatus.NO_SHOW },
    })
    return event
  })
}
