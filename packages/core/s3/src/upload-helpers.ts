// card 31, BRB-M3. Generic, key-focused S3 upload helpers lifted out of an app's upload/presign
// code: callers persist the returned object **key**, never a URL — the same rule the apps already
// follow (e.g. a `signatureKey`/`photoKeys` column). A URL is built only at the moment of serving
// the file, via `presignedGetUrl`.
//
// No tenant string lives here: `bucket` and `prefix` are always parameters. `createS3Service()` is
// called inside each function, never at module scope, so importing this file makes no S3
// connection.
import { createS3Service } from './index'

function randomSuffix(): string {
  return Math.random().toString(36).slice(2, 8)
}

function safeExt(name: string, fallback: string): string {
  const ext = name.split('.').pop()
  if (!ext || ext === name) return fallback
  return ext.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || fallback
}

export interface PutDataUrlObjectOptions {
  bucket: string
  /** Key prefix, e.g. `'signatures/'`. Caller supplies the trailing slash. */
  prefix: string
  dataUrl: string
  /** Stable part of the key before the timestamp/suffix, e.g. a waybill id. */
  baseName: string
}

/**
 * Decodes a `data:image/...;base64,...` URL (e.g. a signature pad export) and stores it as an
 * object. Returns the stored object key, not a URL.
 */
export async function putDataUrlObject({
  bucket,
  prefix,
  dataUrl,
  baseName,
}: PutDataUrlObjectOptions): Promise<string> {
  const match = /^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/.exec(dataUrl)
  if (!match) {
    throw new Error('INVALID_DATA_URL')
  }
  const [, contentType, base64] = match
  const ext = contentType === 'image/png' ? 'png' : safeExt(contentType, 'png')
  const buffer = Buffer.from(base64, 'base64')
  const key = `${prefix}${baseName}-${Date.now()}-${randomSuffix()}.${ext}`

  const s3 = createS3Service()
  await s3.upload({ bucket, fileName: key, file: buffer, contentType })
  return key
}

export interface PutFileObjectOptions {
  bucket: string
  /** Key prefix, e.g. `'photos/'`. Caller supplies the trailing slash. */
  prefix: string
  file: File
  /** Stable part of the key before the timestamp/suffix, e.g. a waybill id. */
  baseName: string
}

/**
 * Stores a `multipart/form-data` `File` (e.g. a cargo/discrepancy photo) as an object. Returns the
 * stored object key, not a URL.
 */
export async function putFileObject({
  bucket,
  prefix,
  file,
  baseName,
}: PutFileObjectOptions): Promise<string> {
  const arrayBuffer = await file.arrayBuffer()
  const buffer = Buffer.from(arrayBuffer)
  const ext = safeExt(file.name, 'jpg')
  const key = `${prefix}${baseName}-${Date.now()}-${randomSuffix()}.${ext}`

  const s3 = createS3Service()
  await s3.upload({
    bucket,
    fileName: key,
    file: buffer,
    contentType: file.type || 'application/octet-stream',
  })
  return key
}

export interface PresignedGetUrlOptions {
  bucket: string
  key: string
  /** Defaults to 300s (5 min) — short on purpose: the URL ends up in the browser's image cache and
   * in the Referer of nothing, so there is no reason to let it outlive the page view. */
  expirySeconds?: number
}

/** Thin wrapper over `S3Service.getPresignedUrl` with a short default expiry. */
export async function presignedGetUrl({
  bucket,
  key,
  expirySeconds = 300,
}: PresignedGetUrlOptions): Promise<string> {
  const s3 = createS3Service()
  return await s3.getPresignedUrl({ bucket, fileName: key, expirySeconds })
}
