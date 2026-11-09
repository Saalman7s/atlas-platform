// Source: apps/etebar/app/api/upload/route.ts (`createS3Service` + buffer handling). Unlike that
// route, these helpers return the stored object **key**, not a URL — callers persist the key
// (`Delivery.signatureKey` / `Delivery.cargoPhotoKey` / `Discrepancy.photoKeys`) and resolve a
// URL only when actually serving the file. `createS3Service()` is called inside each function,
// never at module scope, so importing this file makes no S3 connection.
import { createS3Service } from '@atlas/s3'

/** Bucket name for all barname objects (signatures + photos). Exported so card 8's
 * `waybills/[id]/_lib/presign.ts` can reference the same constant without mirroring the literal. */
export const BUCKET = 'barname'

function randomSuffix(): string {
  return Math.random().toString(36).slice(2, 8)
}

function safeExt(name: string, fallback: string): string {
  const ext = name.split('.').pop()
  if (!ext || ext === name) return fallback
  return ext.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || fallback
}

/**
 * Decodes card 4's `SignaturePad` PNG data URL and stores it under `signatures/`.
 */
export async function putSignature(dataUrl: string, waybillId: string): Promise<string> {
  const match = /^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/.exec(dataUrl)
  if (!match) {
    throw new Error('INVALID_SIGNATURE_DATA_URL')
  }
  const [, contentType, base64] = match
  const ext = contentType === 'image/png' ? 'png' : safeExt(contentType, 'png')
  const buffer = Buffer.from(base64, 'base64')
  const key = `signatures/${waybillId}-${Date.now()}-${randomSuffix()}.${ext}`

  const s3 = createS3Service()
  await s3.upload({ bucket: BUCKET, fileName: key, file: buffer, contentType })
  return key
}

/**
 * Stores a cargo/discrepancy photo (`multipart/form-data` `File`) under `photos/`. Reused by
 * card 9's discrepancy flow — the key, not a URL, is what every photo field in the schema stores.
 */
export async function putPhoto(file: File, waybillId: string): Promise<string> {
  const arrayBuffer = await file.arrayBuffer()
  const buffer = Buffer.from(arrayBuffer)
  const ext = safeExt(file.name, 'jpg')
  const key = `photos/${waybillId}-${Date.now()}-${randomSuffix()}.${ext}`

  const s3 = createS3Service()
  await s3.upload({
    bucket: BUCKET,
    fileName: key,
    file: buffer,
    contentType: file.type || 'application/octet-stream',
  })
  return key
}
