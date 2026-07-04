import { db } from '@/lib/db'
import { savePersonPhoto } from '@/lib/upload'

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
  const relativeKey = await savePersonPhoto(tenantId, person.id, dataUrl)
  return db.person.update({ where: { id: person.id }, data: { photoUrl: relativeKey } })
}
