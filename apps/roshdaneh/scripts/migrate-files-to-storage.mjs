#!/usr/bin/env node
/**
 * Migrate legacy file bytes (PostgreSQL bytea and container-local photos) to the private S3 registry.
 * Dry-run by default. Pass --apply to write. Legacy DB columns/files are kept readable until verified;
 * this script only sets new file references and clears migrated bytes after each successful copy.
 */
import { createHash, randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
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
const report = { avatars: 0, identity: 0, logos: 0, hosting: 0, mizban: 0, skipped: 0, failed: 0 }

function dataUrl(value) {
  const match = /^data:(image\/(?:jpe?g|png|webp|gif));base64,(.+)$/i.exec(value || '')
  if (!match) return null
  const mime = 'image/' + match[1].toLowerCase().replace(/^jpg$/, 'jpeg')
  return { buffer: Buffer.from(match[2], 'base64'), mime }
}

async function storeBytes(purpose, subjectId, scopeId, bytes, mime) {
  const id = randomUUID()
  const objectKey = `${prefixes[purpose]}/migrated-${id}.${ext(mime)}`
  const digest = sha256(bytes)
  if (!apply) return { id, mime, size: bytes.length }
  await s3.upload({ bucket, fileName: objectKey, file: bytes, contentType: mime, bucketProvisioned: true, metadata: { sha256: digest } })
  await social.storedFile.create({ data: { id, purpose, subjectId, scopeId: scopeId || null, bucket, objectKey, mime, size: bytes.length, sha256: digest } })
  return { id, mime, size: bytes.length }
}

async function migrateAvatars() {
  const users = await foundation.user.findMany({ where: { avatarData: { not: null }, avatarFileId: null }, select: { id: true, avatarData: true, avatarMimeType: true } })
  for (const user of users) {
    try {
      const bytes = Buffer.from(user.avatarData)
      const mime = user.avatarMimeType || 'image/jpeg'
      if (!apply) { report.avatars++; continue }
      const stored = await storeBytes('avatar', user.id, null, bytes, mime)
      await foundation.user.update({ where: { id: user.id, avatarFileId: null }, data: { avatarFileId: stored.id, avatarMimeType: stored.mime, avatarData: null } })
      report.avatars++
    } catch (error) { report.failed++; console.error('[avatar] failed', user.id, error instanceof Error ? error.message : 'unknown') }
  }
}

async function migrateIdentityDocuments() {
  const rows = await foundation.registrationApplication.findMany({ where: { identityDocument: { not: null }, identityDocumentFileId: null }, select: { id: true, userId: true, organizationId: true, identityDocument: true, identityDocumentMime: true } })
  for (const row of rows) {
    try {
      const bytes = Buffer.from(row.identityDocument)
      const mime = row.identityDocumentMime || 'image/jpeg'
      if (!apply) { report.identity++; continue }
      const stored = await storeBytes('identity', row.userId, row.organizationId, bytes, mime)
      await foundation.registrationApplication.update({ where: { id: row.id, identityDocumentFileId: null }, data: { identityDocumentFileId: stored.id, identityDocumentMime: stored.mime, identityDocument: null } })
      report.identity++
    } catch (error) { report.failed++; console.error('[identity] failed', row.id, error instanceof Error ? error.message : 'unknown') }
  }
}

async function migrateLogos() {
  const clubs = await social.club.findMany({ where: { logoFileId: null, OR: [{ logoData: { not: null } }, { logoUrl: { startsWith: 'data:' } }] }, select: { id: true, logoData: true, logoMime: true, logoUrl: true } })
  for (const club of clubs) {
    try {
      let bytes = club.logoData ? Buffer.from(club.logoData) : null
      let mime = club.logoMime || 'image/png'
      if (!bytes) {
        const parsed = dataUrl(club.logoUrl)
        if (!parsed) { report.skipped++; continue }
        bytes = parsed.buffer; mime = parsed.mime
      }
      if (!apply) { report.logos++; continue }
      const stored = await storeBytes('logo', club.id, null, bytes, mime)
      await social.club.update({ where: { id: club.id, logoFileId: null }, data: { logoFileId: stored.id, logoMime: stored.mime, logoData: null, logoUrl: null } })
      report.logos++
    } catch (error) { report.failed++; console.error('[logo] failed', club.id, error instanceof Error ? error.message : 'unknown') }
  }
}

async function migrateHostingPhotos() {
  const root = path.resolve(env.BONYAD_HOSTING_UPLOAD_DIR || '/app/uploads/bonyad-roshd/hosting/photos')
  const persons = await foundation.person.findMany({ where: { photoUrl: { not: null }, NOT: { photoUrl: { startsWith: '/api/files/' } } }, select: { id: true, tenantId: true, photoUrl: true } })
  for (const person of persons) {
    try {
      if (person.photoUrl !== `${person.tenantId}/${person.id}.jpg` || !/^[a-zA-Z0-9_-]+$/.test(person.tenantId) || !/^[a-zA-Z0-9_-]+$/.test(person.id)) { report.skipped++; continue }
      if (!apply) { report.hosting++; continue }
      const bytes = await readFile(path.join(root, person.photoUrl))
      const stored = await storeBytes('hosting', person.id, person.tenantId, bytes, 'image/jpeg')
      await foundation.person.update({ where: { id: person.id, photoUrl: person.photoUrl }, data: { photoUrl: `/api/files/${stored.id}` } })
      report.hosting++
    } catch (error) { report.failed++; console.error('[hosting] failed', person.id, error instanceof Error ? error.message : 'unknown') }
  }
}

async function migrateMizbanPhotos() {
  if (!env.MIZBAN_DATABASE_URL) return
  const { PrismaClient: MizbanClient } = await import('@prisma/mizban-client')
  const mizban = new MizbanClient({ adapter: new PrismaPg({ connectionString: env.MIZBAN_DATABASE_URL }) })
  try {
    const root = path.resolve(env.MIZBAN_UPLOAD_DIR || '/app/uploads/mizban/photos')
    const persons = await mizban.person.findMany({ where: { photoUrl: { not: null }, NOT: { photoUrl: { startsWith: '/api/files/' } } }, select: { id: true, tenantId: true, photoUrl: true } })
    for (const person of persons) {
      try {
        if (person.photoUrl !== `${person.tenantId}/${person.id}.jpg` || !/^[a-zA-Z0-9_-]+$/.test(person.tenantId) || !/^[a-zA-Z0-9_-]+$/.test(person.id)) { report.skipped++; continue }
        if (!apply) { report.mizban++; continue }
        const bytes = await readFile(path.join(root, person.photoUrl))
        const stored = await storeBytes('mizban', person.id, person.tenantId, bytes, 'image/jpeg')
        await mizban.person.update({ where: { id: person.id, photoUrl: person.photoUrl }, data: { photoUrl: `/api/files/${stored.id}` } })
        report.mizban++
      } catch (error) { report.failed++; console.error('[mizban] failed', person.id, error instanceof Error ? error.message : 'unknown') }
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
  if (report.failed > 0) process.exitCode = 1
} finally {
  await social.$disconnect()
  await foundation.$disconnect()
}
