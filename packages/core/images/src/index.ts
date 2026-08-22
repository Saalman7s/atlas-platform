import { createHash } from 'crypto'
import { createReadStream } from 'fs'
import sharp from 'sharp'

export interface ImageDimensions {
  width: number
  height: number
}

export interface ImageInfo {
  sha256: string
  width: number
  height: number
}

/**
 * هش SHA-256 از محتوای فایل (stream-based، بدون بارگذاری کامل در حافظه)
 */
export function hashFileSha256(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = createHash('sha256')
    const stream = createReadStream(filePath)
    stream.on('data', (chunk) => hash.update(chunk))
    stream.on('end', () => resolve(hash.digest('hex')))
    stream.on('error', reject)
  })
}

/**
 * هش SHA-256 از Buffer
 */
export function hashBufferSha256(buf: Buffer): string {
  return createHash('sha256').update(buf).digest('hex')
}

/**
 * استخراج ابعاد تصویر با sharp
 */
export async function getImageDimensions(filePath: string): Promise<ImageDimensions> {
  const meta = await sharp(filePath).metadata()
  return { width: meta.width ?? 0, height: meta.height ?? 0 }
}

/**
 * هش SHA-256 + ابعاد تصویر در یک پاس
 * (فایل یک بار خوانده می‌شود)
 */
export async function getImageInfo(filePath: string): Promise<ImageInfo> {
  const [sha256, dims] = await Promise.all([
    hashFileSha256(filePath),
    getImageDimensions(filePath),
  ])
  return { sha256, ...dims }
}
