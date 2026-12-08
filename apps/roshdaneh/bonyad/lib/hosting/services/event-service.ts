import { db, EventStatus, PersonStatus } from '@/bonyad/lib/hosting/db'
import type { CreateEventValues, UpdateEventValues } from '@/bonyad/lib/hosting/validations/event'

/** شناسه‌ی خوانا برای لینک عمومی نظرسنجی/ثبت‌نام: نام دوره با فاصله→خط‌تیره (بدون حذف حروف فارسی) */
function slugifyEventName(name: string): string {
  return name.trim().replace(/\s+/g, '-')
}

async function generateUniqueEventSlug(tenantId: string, name: string, excludeId?: string): Promise<string> {
  const base = slugifyEventName(name) || 'dore'
  let slug = base
  let i = 2
  while (await db.event.findFirst({ where: { tenantId, slug, ...(excludeId ? { id: { not: excludeId } } : {}) } })) {
    slug = `${base}-${i}`
    i++
  }
  return slug
}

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
  const khademCardStart = data.khademCardStart ?? settings?.defaultKhademCardStart ?? 1000
  const khademCardCount = data.khademCardCount ?? settings?.defaultKhademCardCount ?? 200
  const slug = await generateUniqueEventSlug(tenantId, data.name)

  return db.event.create({
    data: {
      tenantId,
      name: data.name,
      slug,
      startDate: new Date(data.startDate),
      startSlot: data.startSlot,
      endDate: new Date(data.endDate),
      endSlot: data.endSlot,
      cardStart,
      cardEnd: cardStart + cardCount - 1,
      khademCardStart,
      khademCardEnd: khademCardStart + khademCardCount - 1,
      status: EventStatus.DRAFT,
      breakfastStart: data.breakfastStart ?? settings?.defaultBreakfastStart ?? '06:00',
      breakfastEnd: data.breakfastEnd ?? settings?.defaultBreakfastEnd ?? '08:00',
      lunchStart: data.lunchStart ?? settings?.defaultLunchStart ?? '12:00',
      lunchEnd: data.lunchEnd ?? settings?.defaultLunchEnd ?? '14:00',
      dinnerStart: data.dinnerStart ?? settings?.defaultDinnerStart ?? '19:00',
      dinnerEnd: data.dinnerEnd ?? settings?.defaultDinnerEnd ?? '21:00',
    },
  })
}

export async function updateEvent(tenantId: string, id: string, data: UpdateEventValues) {
  const existing = await getEventOrThrow(tenantId, id)
  const slug = data.name !== existing.name ? await generateUniqueEventSlug(tenantId, data.name, id) : undefined
  const khademCardStart = data.khademCardStart ?? existing.khademCardStart ?? undefined
  const khademCardEnd =
    data.khademCardStart != null && data.khademCardCount != null
      ? data.khademCardStart + data.khademCardCount - 1
      : (existing.khademCardEnd ?? undefined)

  return db.event.update({
    where: { id },
    data: {
      name: data.name,
      ...(slug && { slug }),
      startDate: new Date(data.startDate),
      startSlot: data.startSlot,
      endDate: new Date(data.endDate),
      endSlot: data.endSlot,
      cardStart: data.cardStart,
      cardEnd: data.cardStart + data.cardCount - 1,
      khademCardStart,
      khademCardEnd,
      breakfastStart: data.breakfastStart,
      breakfastEnd: data.breakfastEnd,
      lunchStart: data.lunchStart,
      lunchEnd: data.lunchEnd,
      dinnerStart: data.dinnerStart,
      dinnerEnd: data.dinnerEnd,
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
        where: { tenantId, eventId: { in: closing.map((e) => e.id) }, status: { in: [PersonStatus.REGISTERED, PersonStatus.TENTATIVE] } },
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
    const event = await tx.event.update({ where: { id }, data: { status: EventStatus.CLOSED, closedAt: new Date() } })
    // BR-11: میهمانانی که ثبت‌نام آنلاین کرده ولی پذیرش نشده‌اند، هنگام بسته‌شدن دوره «انصراف از حضور» می‌شوند.
    await tx.person.updateMany({
      where: { tenantId, eventId: id, status: { in: [PersonStatus.REGISTERED, PersonStatus.TENTATIVE] } },
      data: { status: PersonStatus.NO_SHOW },
    })
    return event
  })
}
