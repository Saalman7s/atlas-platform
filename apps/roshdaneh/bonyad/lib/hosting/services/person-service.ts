import { db, PersonStatus, PersonType } from '@/bonyad/lib/hosting/db'
import { replacePhoto } from '@/lib/storage/photos'

export async function getPersonOrThrow(tenantId: string, eventId: string, personId: string) {
  const person = await db.person.findFirst({ where: { id: personId, tenantId, eventId } })
  if (!person) throw new Error('NOT_FOUND: فرد یافت نشد')
  return person
}

/** فقط برای نمایش عکس؛ به eventِ جاری محدود نیست چون ممکن است بعد از پایان دوره هم دیده شود. */
export async function getPersonForPhotoView(tenantId: string, personId: string) {
  return db.person.findFirst({ where: { id: personId, tenantId }, select: { photoUrl: true } })
}

export async function setPersonPhoto(tenantId: string, eventId: string, personId: string, dataUrl: string) {
  const person = await getPersonOrThrow(tenantId, eventId, personId)
  return replacePhoto('hosting', person, dataUrl, (photoUrl) => db.person.update({
    where: { id: person.id, tenantId, eventId, photoUrl: person.photoUrl }, data: { photoUrl }, select: { photoUrl: true },
  }))
}

export async function clearPersonPhoto(tenantId: string, eventId: string, personId: string) {
  const person = await getPersonOrThrow(tenantId, eventId, personId)
  return replacePhoto('hosting', person, null, (photoUrl) => db.person.update({
    where: { id: person.id, tenantId, eventId, photoUrl: person.photoUrl }, data: { photoUrl }, select: { photoUrl: true },
  }))
}

/**
 * جست‌وجوی میهمانان حاضر دوره‌ی جاری با نام/کد ملی/موبایل/شماره کارت — برای انتخاب سپارنده‌ی امانت
 * (به‌جای تایپ آزاد این فیلدها، BR جدید امانات: سپارنده باید از بین میهمانان حاضر انتخاب شود).
 * با groupId اختیاری: نتایج به اعضای همان گروه محدود می‌شود (برای دیالوگ ثبت امانت در صفحه‌ی
 * جزئیات گروه)؛ در این حالت حتی بدون متن جست‌وجو هم فهرست اعضای گروه برگردانده می‌شود چون
 * گروه‌ها معمولاً کوچک‌اند و نیازی به تایپ نیست.
 */
export async function searchPresentPersons(tenantId: string, eventId: string, query: string, groupId?: string) {
  const q = query.trim()
  if (!q && !groupId) return []
  // طول ≤۹ رقم تا از overflow ستون Int (کد ملی ۱۰رقمی است و می‌تواند از سقف Int عبور کند) جلوگیری شود
  const cardNumberFilter = /^\d+$/.test(q) && q.length <= 9 ? Number(q) : undefined

  return db.person.findMany({
    where: {
      tenantId,
      eventId,
      personType: PersonType.GUEST,
      status: { not: PersonStatus.CANCELLED },
      ...(groupId ? { groupId } : {}),
      ...(q
        ? {
            OR: [
              { firstName: { contains: q, mode: 'insensitive' } },
              { lastName: { contains: q, mode: 'insensitive' } },
              { nationalCode: { contains: q } },
              { mobile: { contains: q } },
              ...(cardNumberFilter !== undefined ? [{ card: { number: cardNumberFilter } }] : []),
            ],
          }
        : {}),
    },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      nationalCode: true,
      mobile: true,
      photoUrl: true,
      group: { select: { id: true, code: true } },
      card: { select: { number: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 10,
  })
}
