#!/usr/bin/env node
/**
 * Migrate legacy file bytes (PostgreSQL bytea and container-local photos) to the private S3 registry.
 * Dry-run by default. Pass --apply to write. Legacy DB columns/files are kept readable until verified;
 * this script only sets new file references after reading back each verified copy.
 */
import { createHash, randomUUID } from 'node:crypto'
import { open, realpath } from 'node:fs/promises'
import { constants } from 'node:fs'
import sharp from 'sharp'
import path from 'node:path'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient as SocialClient } from '@prisma/roshdaneh-client'
import { PrismaClient as BonyadClient } from '@prisma/bonyad-roshd-client'
import { createS3Service } from '@atlas/s3'

const apply = process.argv.includes('--apply')
const env = process.env
const bucket = env.ROSHDANEH_S3_BUCKET
const port = Number(env.S3_PORT || (env.S3_USE_SSL === 'false' ? 9000 : 443))
const useSSL = env.S3_USE_SSL !== 'false'
if (!bucket || !env.S3_ENDPOINT || !env.S3_ACCESS_KEY || !env.S3_SECRET_KEY || !env.ROSHDANEH_DATABASE_URL || !env.BONYAD_ROSHD_DATABASE_URL) {
  console.error('Missing required env: ROSHDANEH_DATABASE_URL, BONYAD_ROSHD_DATABASE_URL, S3_ENDPOINT, S3_PORT, S3_USE_SSL, S3_ACCESS_KEY, S3_SECRET_KEY, ROSHDANEH_S3_BUCKET')
  process.exit(2)
}
const s3 = createS3Service({ endPoint: env.S3_ENDPOINT, port, useSSL, accessKey: env.S3_ACCESS_KEY, secretKey: env.S3_SECRET_KEY, region: env.S3_REGION || 'us-east-1' })
const social = new SocialClient({ adapter: new PrismaPg({ connectionString: env.ROSHDANEH_DATABASE_URL }) })
const foundation = new BonyadClient({ adapter: new PrismaPg({ connectionString: env.BONYAD_ROSHD_DATABASE_URL }) })

const prefixes = { avatar: 'avatars', logo: 'club-logos', identity: 'identity-documents', hosting: 'hosting-photos', mizban: 'mizban-photos' }
const ext = (mime) => ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'application/pdf': 'pdf' }[mime] || 'bin')
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex')
const report = { bytes: 0, verified: 0, avatars: 0, identity: 0, logos: 0, hosting: 0, mizban: 0, skipped: 0, failed: 0 }

async function* batches(model, query) {
  let last
  while (true) {
    const rows = await model.findMany({ ...query, where: { ...query.where, id: { gt: last } }, orderBy: { id: 'asc' }, take: 4 })
    if (!rows.length) return
    yield* rows
    last = rows.at(-1).id
  }
}

async function localPhoto(root, key) {
  const filename = path.join(await realpath(root), key)
  if (await realpath(filename) !== filename) throw new Error('Invalid path')
  const handle = await open(filename, constants.O_RDONLY | constants.O_NOFOLLOW)
  try {
    const info = await handle.stat()
    if (!info.isFile() || info.size > 5 * 1024 * 1024) throw new Error('Invalid file')
    return await handle.readFile()
  } finally { await handle.close() }
}

function dataUrl(value) {
  const match = /^data:(image\/(?:jpe?g|png|webp|gif));base64,(.+)$/i.exec(value || '')
  if (!match) return null
  const mime = match[1].toLowerCase().replace('image/jpg', 'image/jpeg')
  return { buffer: Buffer.from(match[2], 'base64'), mime }
}

async function storeBytes(purpose, subjectId, scopeId, bytes, mime) {
  const limit = purpose === 'logo' ? 600 * 1024 : 5 * 1024 * 1024
  if (!bytes.length || bytes.length > limit || !['image/jpeg', 'image/png', 'image/webp', ...(purpose === 'logo' ? ['image/gif'] : [])].includes(mime)) throw new Error('Invalid input')
  const image = sharp(bytes, { limitInputPixels: 32000000 })
  if ('image/' + (await image.metadata()).format !== mime) throw new Error('Invalid format')
  await image.resize(1, 1).raw().toBuffer()
  report.bytes += bytes.length
  const id = randomUUID()
  const objectKey = `${prefixes[purpose]}/migrated-${id}.${ext(mime)}`
  const digest = sha256(bytes)
  if (!apply) return { id, mime, size: bytes.length }
  await s3.upload({ bucket, fileName: objectKey, file: bytes, contentType: mime, bucketProvisioned: true, metadata: { sha256: digest } })
  const hash = createHash('sha256')
  let size = 0
  for await (const chunk of await s3.download(bucket, objectKey)) {
    size += chunk.length
    if (size > bytes.length) throw new Error('Size mismatch')
    hash.update(chunk)
  }
  if (size !== bytes.length || hash.digest('hex') !== digest) throw new Error('Checksum mismatch')
  report.verified++
  await social.storedFile.create({ data: { id, purpose, subjectId, scopeId: scopeId || null, bucket, objectKey, mime, size: bytes.length, sha256: digest } })
  return { id, mime, size: bytes.length }
}

async function migrateAvatars() {
  const users = batches(foundation.user, { where: { avatarData: { not: null }, avatarFileId: null }, select: { id: true, avatarData: true, avatarMimeType: true } })
  for await (const user of users) {
    try {
      const bytes = Buffer.from(user.avatarData)
      const mime = user.avatarMimeType || 'image/jpeg'
      const stored = await storeBytes('avatar', user.id, null, bytes, mime)
      if (apply) await foundation.user.update({ where: { id: user.id, avatarFileId: null, avatarData: user.avatarData }, data: { avatarFileId: stored.id, avatarMimeType: stored.mime } })
      report.avatars++
    } catch { report.failed++; console.error('[avatar] failed') }
  }
}

async function migrateIdentityDocuments() {
  const rows = batches(foundation.registrationApplication, { where: { identityDocument: { not: null }, identityDocumentFileId: null }, select: { id: true, userId: true, organizationId: true, identityDocument: true, identityDocumentMime: true } })
  for await (const row of rows) {
    try {
      const bytes = Buffer.from(row.identityDocument)
      const mime = row.identityDocumentMime || 'image/jpeg'
      const stored = await storeBytes('identity', row.userId, row.organizationId, bytes, mime)
      if (apply) await foundation.registrationApplication.update({ where: { id: row.id, identityDocumentFileId: null, identityDocument: row.identityDocument, organizationId: row.organizationId }, data: { identityDocumentFileId: stored.id, identityDocumentMime: stored.mime } })
      report.identity++
    } catch { report.failed++; console.error('[identity] failed') }
  }
}

async function migrateLogos() {
  const clubs = batches(social.club, { where: { logoFileId: null, OR: [{ logoData: { not: null } }, { logoUrl: { startsWith: 'data:' } }] }, select: { id: true, logoData: true, logoMime: true, logoUrl: true } })
  for await (const club of clubs) {
    try {
      let bytes = club.logoData ? Buffer.from(club.logoData) : null
      let mime = club.logoMime || 'image/png'
      if (!bytes) {
        const parsed = dataUrl(club.logoUrl)
        if (!parsed) { report.skipped++; continue }
        bytes = parsed.buffer; mime = parsed.mime
      }
      const stored = await storeBytes('logo', club.id, null, bytes, mime)
      if (apply) await social.club.update({ where: { id: club.id, logoFileId: null, logoData: club.logoData, logoUrl: club.logoUrl }, data: { logoFileId: stored.id, logoMime: stored.mime, logoUrl: null } })
      report.logos++
    } catch { report.failed++; console.error('[logo] failed') }
  }
}

async function migrateHostingPhotos() {
  const root = path.resolve(env.BONYAD_HOSTING_UPLOAD_DIR || '/app/uploads/bonyad-roshd/hosting/photos')
  const persons = batches(foundation.person, { where: { photoUrl: { not: null }, NOT: { photoUrl: { startsWith: '/api/files/' } } }, select: { id: true, tenantId: true, photoUrl: true } })
  for await (const person of persons) {
    try {
      if (person.photoUrl !== `${person.tenantId}/${person.id}.jpg` || !/^[a-zA-Z0-9_-]+$/.test(person.tenantId) || !/^[a-zA-Z0-9_-]+$/.test(person.id)) { report.skipped++; continue }
      const bytes = await localPhoto(root, person.photoUrl)
      const stored = await storeBytes('hosting', person.id, person.tenantId, bytes, 'image/jpeg')
      if (apply) await foundation.person.update({ where: { id: person.id, tenantId: person.tenantId, photoUrl: person.photoUrl }, data: { photoUrl: `/api/files/${stored.id}` } })
      report.hosting++
    } catch { report.failed++; console.error('[hosting] failed') }
  }
}

async function migrateMizbanPhotos() {
  if (!env.MIZBAN_DATABASE_URL) return
  const { PrismaClient: MizbanClient } = await import('@prisma/mizban-client')
  const mizban = new MizbanClient({ adapter: new PrismaPg({ connectionString: env.MIZBAN_DATABASE_URL }) })
  try {
    const root = path.resolve(env.MIZBAN_UPLOAD_DIR || '/app/uploads/mizban/photos')
    const persons = batches(mizban.person, { where: { photoUrl: { not: null }, NOT: { photoUrl: { startsWith: '/api/files/' } } }, select: { id: true, tenantId: true, photoUrl: true } })
    for await (const person of persons) {
      try {
        if (person.photoUrl !== `${person.tenantId}/${person.id}.jpg` || !/^[a-zA-Z0-9_-]+$/.test(person.tenantId) || !/^[a-zA-Z0-9_-]+$/.test(person.id)) { report.skipped++; continue }
        const bytes = await localPhoto(root, person.photoUrl)
        const stored = await storeBytes('mizban', person.id, person.tenantId, bytes, 'image/jpeg')
        if (apply) await mizban.person.update({ where: { id: person.id, tenantId: person.tenantId, photoUrl: person.photoUrl }, data: { photoUrl: `/api/files/${stored.id}` } })
        report.mizban++
      } catch { report.failed++; console.error('[mizban] failed') }
    }
  } finally { await mizban.$disconnect() }
}

try {
  await migrateAvatars()
  await migrateIdentityDocuments()
  await migrateLogos()
  await migrateHostingPhotos()
  await migrateMizbanPhotos()
  console.log(JSON.stringify({ mode: apply ? 'apply' : 'dry-run', bucket, ...report }, null, 2))
  if (report.failed || report.skipped) process.exitCode = 1
} finally {
  await social.$disconnect()
  await foundation.$disconnect()
}
