import { createHash, randomUUID } from 'node:crypto'
import { createS3Service } from '@atlas/s3'
import { db, type StoredFile } from '@/lib/db'
import { InvalidImage, maxImage, prefixes, validateImage, validateReceipt, type ImageInput, type Purpose } from './images'

export type Binding = { purpose: Purpose; subjectId: string; scopeId: string | null }

export { InvalidImage }
export class StorageUnavailable extends Error {
  constructor() {
    super('ذخیره‌سازی فایل در دسترس نیست. دوباره تلاش کنید.')
    this.name = 'StorageUnavailable'
  }
}

export function fileError(error: unknown) {
  if (error instanceof InvalidImage) return Response.json({ success: false, error: error.message }, { status: error.status })
  if (error && typeof error === 'object' && 'code' in error && error.code === 'P2025') {
    return Response.json({ success: false, error: 'اطلاعات تغییر کرده است. دوباره تلاش کنید.' }, { status: 409 })
  }
  return Response.json({ success: false, error: new StorageUnavailable().message }, { status: 503 })
}

export function missing() {
  return Response.json({ success: false, error: 'فایل یافت نشد.' }, { status: 404 })
}

function storage() {
  const { S3_ENDPOINT: endPoint, S3_PORT, S3_ACCESS_KEY: accessKey, S3_SECRET_KEY: secretKey,
    S3_REGION: region = 'us-east-1', ROSHDANEH_S3_BUCKET: bucket } = process.env
  const useSSL = process.env.S3_USE_SSL !== 'false'
  const port = Number(S3_PORT || (useSSL ? 443 : 9000))
  if (!endPoint || !accessKey || !secretKey || !bucket || accessKey === 'minioadmin' || secretKey === 'minioadmin'
    || !Number.isInteger(port) || port < 1 || port > 65535) throw new StorageUnavailable()
  return { bucket, client: createS3Service({ endPoint, port, accessKey, secretKey, region, useSSL }) }
}

export const checksum = (data: Buffer) => createHash('sha256').update(data).digest('hex')

async function download(row: StoredFile) {
  const { bucket, client } = storage()
  if (row.bucket !== bucket || row.size > maxImage) throw new StorageUnavailable()
  const stream = await client.download(bucket, row.objectKey)
  const chunks: Buffer[] = []
  let total = 0
  for await (const chunk of stream) {
    total += chunk.length
    if (total > row.size) throw new StorageUnavailable()
    chunks.push(chunk)
  }
  const data = Buffer.concat(chunks, total)
  if (total !== row.size || checksum(data) !== row.sha256) throw new StorageUnavailable()
  return data
}

export async function retire(id: string | null | undefined, binding: Binding) {
  if (!id) return
  try {
    await db.storedFile.updateMany({ where: { id, ...binding, deletedAt: null }, data: { deletedAt: new Date() } })
  } catch {
    // Domain references remain authoritative. A reconciliation pass can retry this safely.
    console.error('[storage] retirement pending', { id, purpose: binding.purpose })
  }
}

export async function store(binding: Binding, input: ImageInput, preserve = false) {
  const { buffer, mime } = binding.purpose === 'receipt'
    ? await validateReceipt(input)
    : await validateImage(binding.purpose, input, preserve)
  const id = randomUUID()
  const extension = mime === 'application/pdf' ? 'pdf' : mime.split('/')[1].replace('jpeg', 'jpg')
  const objectKey = `${prefixes[binding.purpose]}/${randomUUID()}.${extension}`
  try {
    const { bucket, client } = storage()
    const sha256 = checksum(buffer)
    await client.upload({ bucket, fileName: objectKey, file: buffer, contentType: mime, bucketProvisioned: true })
    const row = await db.storedFile.create({ data: { id, ...binding, bucket, objectKey, mime, size: buffer.length, sha256 } })
    if (preserve) await download(row)
    return { id, mime, size: row.size }
  } catch {
    console.error('[storage] write failed', { id, purpose: binding.purpose })
    throw new StorageUnavailable()
  }
}

export async function activeFile(id: string, binding: Binding) {
  return db.storedFile.findFirst({ where: { id, ...binding, deletedAt: null } })
}

export async function verifiedBuffer(row: StoredFile) {
  try { return await download(row) } catch {
    console.error('[storage] read failed', { id: row.id, purpose: row.purpose })
    throw new StorageUnavailable()
  }
}

const imageMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const receiptMimeTypes = [...imageMimes.filter((mime) => mime !== 'image/gif'), 'application/pdf']

function fileHeaders(mime: string, disposition: string) {
  return {
    'Content-Type': mime, 'Cache-Control': 'private, no-store, max-age=0',
    'Content-Disposition': disposition,
    'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox",
  }
}

export function imageResponse(bytes: Uint8Array, mime: string, attachment = false) {
  if (!imageMimes.includes(mime)) return missing()
  return new Response(new Uint8Array(bytes), { headers: fileHeaders(mime, attachment ? 'attachment; filename="registration-document"' : 'inline') })
}

export function receiptResponse(bytes: Uint8Array, mime: string) {
  if (!receiptMimeTypes.includes(mime)) return missing()
  const extension = mime === 'application/pdf' ? 'pdf' : mime.split('/')[1].replace('jpeg', 'jpg')
  return new Response(new Uint8Array(bytes), { headers: fileHeaders(mime, `inline; filename="payment-receipt.${extension}"`) })
}

// Only call after the domain route verifies both audience and current reference.
export async function serve(id: string, binding: Binding) {
  try {
    const row = await activeFile(id, binding)
    if (!row) return missing()
    const bytes = await verifiedBuffer(row)
    if (binding.purpose === 'receipt') return receiptResponse(bytes, row.mime)
    return imageResponse(bytes, row.mime, binding.purpose === 'identity')
  } catch (error) { return fileError(error) }
}

/** Resolve a private receipt and enforce the binding of the live payment reference. */
export async function serveReceipt(id: string, binding: Binding) {
  return serve(id, binding)
}
