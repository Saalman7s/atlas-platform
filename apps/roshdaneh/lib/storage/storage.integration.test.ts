import { randomUUID } from 'node:crypto'
import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { db } from '@/lib/db'
import { activeFile, checksum, InvalidImage, retire, serve, StorageUnavailable, store, verifiedBuffer } from './index'
import { avatarBinding, logoBinding, receiptBinding } from './domain'
import { validateImage, validateReceipt } from './images'
import { receiptResponse } from './index'

const enabled = Boolean(process.env.ROSHDANEH_S3_BUCKET && process.env.S3_ENDPOINT && process.env.ROSHDANEH_TEST_DATABASE_URL)
const subjects = new Set<string>()

let png: Buffer
let largePng: Buffer
let pdf: Buffer

beforeAll(async () => {
  png = await sharp({ create: { width: 1200, height: 900, channels: 3, background: { r: 180, g: 90, b: 60 } } }).png().toBuffer()
  largePng = await sharp({ create: { width: 600, height: 600, channels: 4, noise: { type: 'gaussian', mean: 120, sigma: 60 } } }).png().toBuffer()
  pdf = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n')
})

afterAll(async () => {
  for (const subjectId of subjects) await db.storedFile.deleteMany({ where: { subjectId } })
})

describe.skipIf(!enabled)('private object storage', () => {
  it('stores an avatar in object storage, resizes it to <=512 webp and verifies integrity', async () => {
    const subjectId = `test-${randomUUID()}`
    subjects.add(subjectId)
    const binding = avatarBinding(subjectId)
    const stored = await store(binding, { buffer: png, mime: 'image/png' })
    expect(stored.mime).toBe('image/webp')
    expect(stored.size).toBeLessThan(png.length)
    const row = await activeFile(stored.id, binding)
    expect(row).toBeTruthy()
    expect(row?.bucket).toBe(process.env.ROSHDANEH_S3_BUCKET)
    const bytes = await verifiedBuffer(row!)
    expect(row?.sha256).toBe(checksum(bytes))
    const meta = await sharp(bytes).metadata()
    expect(meta.format).toBe('webp')
    expect(meta.width).toBeLessThanOrEqual(512)
    expect(meta.height).toBeLessThanOrEqual(512)
    const response = await serve(stored.id, binding)
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe('image/webp')
    expect(response.headers.get('cache-control')).toContain('private, no-store')
    expect(response.headers.get('x-content-type-options')).toBe('nosniff')
    expect(await activeFile(stored.id, logoBinding(subjectId))).toBeNull()
    await retire(stored.id, binding)
    expect((await serve(stored.id, binding)).status).toBe(404)
  })

  it('rejects wrong magic bytes, unsupported types and oversized files', async () => {
    await expect(validateImage('avatar', { buffer: Buffer.from('not an image'), mime: 'image/png' })).rejects.toBeInstanceOf(InvalidImage)
    await expect(validateImage('avatar', { buffer: png, mime: 'image/gif' })).rejects.toBeInstanceOf(InvalidImage)
    const huge = { buffer: Buffer.alloc(5 * 1024 * 1024 + 1, 1), mime: 'image/jpeg' }
    await expect(validateImage('avatar', huge)).rejects.toMatchObject({ status: 413 })
    await expect(validateReceipt({ buffer: Buffer.from('GIF89a-fake'), mime: 'image/gif' })).rejects.toBeInstanceOf(InvalidImage)
    await expect(validateReceipt({ buffer: Buffer.from('%PDF-missing body'), mime: 'application/pdf' })).resolves.toMatchObject({ mime: 'application/pdf' })
    await expect(validateReceipt({ buffer: Buffer.from('plain text'), mime: 'application/pdf' })).rejects.toBeInstanceOf(InvalidImage)
    await expect(validateReceipt({ buffer: Buffer.from('corrupt', 'utf8'), mime: 'image/png' })).rejects.toBeInstanceOf(InvalidImage)
  })

  it('enforces the logo 600KB limit', async () => {
    const small = await sharp({ create: { width: 256, height: 256, channels: 3, background: { r: 20, g: 80, b: 160 } } }).png().toBuffer()
    await expect(validateImage('logo', { buffer: small, mime: 'image/png' })).resolves.toMatchObject({ mime: 'image/webp' })
    const oversized = Buffer.concat([small, Buffer.alloc(610 * 1024)])
    await expect(validateImage('logo', { buffer: oversized, mime: 'image/png' })).rejects.toMatchObject({ status: 413 })
  })

  it('stores a private PDF receipt and serves it only for the exact payment binding', async () => {
    const paymentId = `test-pay-${randomUUID()}`
    const orgId = `org-${randomUUID()}`
    subjects.add(paymentId)
    const binding = receiptBinding(paymentId, orgId)
    const stored = await store(binding, { buffer: pdf, mime: 'application/pdf' })
    expect(stored.mime).toBe('application/pdf')
    const row = await activeFile(stored.id, binding)
    expect(row?.sha256).toBe(checksum(pdf))
    const response = await serve(stored.id, binding)
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe('application/pdf')
    expect(response.headers.get('cache-control')).toContain('private, no-store')
    expect(response.headers.get('x-content-type-options')).toBe('nosniff')
    expect(Buffer.from(await response.arrayBuffer()).equals(pdf)).toBe(true)
    expect((await serve(stored.id, receiptBinding(paymentId, 'other-org'))).status).toBe(404)
    expect((await serve(stored.id, avatarBinding(paymentId))).status).toBe(404)
    const bad = receiptResponse(new Uint8Array([1, 2, 3]), 'text/html')
    expect(bad.status).toBe(404)
  })

  it('returns a clear unavailable error when object storage credentials or bucket are wrong', async () => {
    const original = process.env.S3_SECRET_KEY
    process.env.S3_SECRET_KEY = 'wrong-secret-value-for-test'
    try {
      await expect(store(avatarBinding(`test-${randomUUID()}`), { buffer: png, mime: 'image/png' })).rejects.toBeInstanceOf(StorageUnavailable)
    } finally {
      process.env.S3_SECRET_KEY = original
    }
  })
})
