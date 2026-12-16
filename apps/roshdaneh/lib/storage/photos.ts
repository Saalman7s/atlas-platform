import { open, realpath } from 'node:fs/promises'
import { constants } from 'node:fs'
import path from 'node:path'
import { imageResponse, missing, retire, serve, store } from './index'
import { dataImage, maxImage } from './images'

export type PhotoSource = 'hosting' | 'mizban'
export const photoBinding = (purpose: PhotoSource, scopeId: string, subjectId: string) => ({ purpose, scopeId, subjectId })
export const photoUrl = (fileId: string) => `/api/files/${fileId}`
export function photoId(value: string | null) {
  return value?.match(/^\/api\/files\/([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})$/)?.[1]
}

type Person = { id: string; tenantId: string; photoUrl: string | null }

export async function replacePhoto(source: PhotoSource, person: Person, dataUrl: string | null,
  commit: (url: string | null) => Promise<{ photoUrl: string | null }>) {
  const binding = photoBinding(source, person.tenantId, person.id)
  const file = dataUrl === null ? null : await store(binding, dataImage(dataUrl))
  const result = await commit(file ? photoUrl(file.id) : null)
  await retire(photoId(person.photoUrl), binding)
  return result
}

export async function legacyPhoto(source: PhotoSource, person: Person) {
  const { tenantId, id, photoUrl: key } = person
  if (![tenantId, id].every((v) => /^[a-zA-Z0-9_-]+$/.test(v)) || key !== `${tenantId}/${id}.jpg`) throw new Error('INVALID_LEGACY_PATH')
  const base = await realpath(source === 'hosting'
    ? process.env.BONYAD_HOSTING_UPLOAD_DIR || '/app/uploads/bonyad-roshd/hosting/photos'
    : process.env.MIZBAN_UPLOAD_DIR || '/app/uploads/mizban/photos')
  const filename = path.join(base, key)
  if (await realpath(filename) !== filename) throw new Error('INVALID_LEGACY_PATH')
  const handle = await open(filename, constants.O_RDONLY | constants.O_NOFOLLOW)
  try {
    const stat = await handle.stat()
    if (!stat.isFile() || !stat.size || stat.size > maxImage) throw new Error('INVALID_LEGACY_SIZE')
    return await handle.readFile()
  } finally { await handle.close() }
}

export async function readPhoto(source: PhotoSource, person: Person) {
  const fileId = photoId(person.photoUrl)
  if (fileId) return serve(fileId, photoBinding(source, person.tenantId, person.id))
  try { return imageResponse(await legacyPhoto(source, person), 'image/jpeg') } catch { return missing() }
}
