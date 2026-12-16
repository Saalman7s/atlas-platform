import { db as foundation } from '@/bonyad/lib/db'
import { db } from '@/lib/db'
import { imageResponse, missing, serve, store, retire } from './index'
import { dataImage } from './images'

export const avatarBinding = (subjectId: string) => ({ purpose: 'avatar' as const, subjectId, scopeId: null })
export const logoBinding = (subjectId: string) => ({ purpose: 'logo' as const, subjectId, scopeId: null })
export const identityBinding = (subjectId: string, scopeId: string) => ({ purpose: 'identity' as const, subjectId, scopeId })
export const receiptBinding = (subjectId: string, scopeId: string) => ({ purpose: 'receipt' as const, subjectId, scopeId })

export async function readAvatar(id: string, organizationId?: string) {
  const where = { id, organizationId, isActive: true }
  const user = await foundation.user.findFirst({ where, select: { avatarFileId: true, avatarMimeType: true } })
  if (user?.avatarFileId) return serve(user.avatarFileId, avatarBinding(id))
  if (!user?.avatarMimeType) return missing()
  const legacy = await foundation.user.findFirst({ where: { ...where, avatarFileId: null }, select: { avatarData: true, avatarMimeType: true } })
  return legacy?.avatarData && legacy.avatarMimeType ? imageResponse(legacy.avatarData, legacy.avatarMimeType) : missing()
}

export async function readLogo(id: string) {
  const club = await db.club.findUnique({ where: { id }, select: { logoFileId: true } })
  if (club?.logoFileId) return serve(club.logoFileId, logoBinding(id))
  const legacy = await db.club.findUnique({ where: { id, logoFileId: null }, select: { logoData: true, logoMime: true, logoUrl: true } })
  if (legacy?.logoData && legacy.logoMime) return imageResponse(legacy.logoData, legacy.logoMime)
  if (legacy?.logoUrl?.startsWith('data:')) {
    try {
      const { buffer, mime } = dataImage(legacy.logoUrl)
      return imageResponse(buffer, mime)
    } catch { return missing() }
  }
  return missing()
}

export async function updateLogo(club: { id: string; logoFileId: string | null; managerId: string | null },
  image: string | null, changes: { name?: string; about?: string | null; city?: string | null } = {}) {
  const binding = logoBinding(club.id)
  const file = image ? await store(binding, dataImage(image)) : null
  const result = await db.club.update({
    where: { id: club.id, logoFileId: club.logoFileId, managerId: club.managerId },
    data: { ...changes, logoFileId: file?.id ?? null, logoMime: file?.mime ?? null, logoUrl: null, logoData: null },
    select: { id: true, managerId: true, name: true, about: true, city: true, logoMime: true, logoUrl: true },
  })
  await retire(club.logoFileId, binding)
  return result
}
