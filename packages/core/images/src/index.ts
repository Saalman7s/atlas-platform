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
 * پیکربندی پردازش تصویر — معادل IMAGE_CONFIG پایتون (kalapix/config.py)
 */
export const IMAGE_CONFIG = {
  maxWidth: 1200,
  maxHeight: 1200,
  thumbnailSize: 300,
  jpegQuality: 85,
  webpQuality: 80,
} as const

export interface OptimizeResult {
  /** بافر JPEG بهینه‌شده — فقط اگر resize لازم بود تغییر ابعاد داده شده */
  buffer: Buffer
  resized: boolean
  width: number
  height: number
}

/**
 * پورت بخش «بهینه‌سازی» optimizer.py: تبدیل RGBA/پالت به RGB و ریسایز در صورت
 * بزرگ‌تر بودن از حد مجاز (LANCZOS در Pillow ≈ sharp's default kernel: lanczos3)،
 * سپس ذخیره JPEG با کیفیت مشخص. بدون فایل موقت — همه‌چیز در حافظه.
 */
export async function optimizeImage(
  buffer: Buffer,
  opts: { maxWidth?: number; maxHeight?: number; quality?: number } = {},
): Promise<OptimizeResult> {
  const maxWidth = opts.maxWidth ?? IMAGE_CONFIG.maxWidth
  const maxHeight = opts.maxHeight ?? IMAGE_CONFIG.maxHeight
  const quality = opts.quality ?? IMAGE_CONFIG.jpegQuality

  const image = sharp(buffer).rotate() // EXIF orientation را اعمال و حذف می‌کند
  const meta = await image.metadata()
  const width = meta.width ?? 0
  const height = meta.height ?? 0
  const resized = width > maxWidth || height > maxHeight

  const out = await image
    .resize({ width: maxWidth, height: maxHeight, fit: 'inside', withoutEnlargement: true, kernel: 'lanczos3' })
    .flatten({ background: '#ffffff' }) // معادل تبدیل RGBA/P به RGB پایتون
    .jpeg({ quality, mozjpeg: true })
    .toBuffer({ resolveWithObject: true })

  return { buffer: out.data, resized, width: out.info.width, height: out.info.height }
}

/**
 * تبدیل به WebP — پورت مستقیم بخش WebP در optimizer.py
 */
export async function toWebp(buffer: Buffer, quality: number = IMAGE_CONFIG.webpQuality): Promise<Buffer> {
  return sharp(buffer).rotate().webp({ quality }).toBuffer()
}

/**
 * تولید بندانگشتی مربعی (thumbnail) — پورت بخش thumbnail در optimizer.py
 */
export async function generateThumbnail(
  buffer: Buffer,
  size: number = IMAGE_CONFIG.thumbnailSize,
  quality: number = IMAGE_CONFIG.jpegQuality,
): Promise<Buffer> {
  return sharp(buffer)
    .rotate()
    .resize({ width: size, height: size, fit: 'inside', withoutEnlargement: true, kernel: 'lanczos3' })
    .flatten({ background: '#ffffff' })
    .jpeg({ quality })
    .toBuffer()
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
 * مثل getImageDimensions ولی از Buffer در حافظه، بدون نوشتن فایل موقت —
 * برای مسیرهایی که تصویر از شبکه دانلود شده و فقط نیاز به بررسی سریع ابعاد دارند.
 */
export async function getImageDimensionsFromBuffer(buffer: Buffer): Promise<ImageDimensions> {
  const meta = await sharp(buffer).metadata()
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

const PHASH_SIZE = 9 // 9x8 grayscale → 8x8 = 64 مقایسه‌ی افقی → هش ۶۴بیتی

/**
 * هش ادراکی (perceptual hash) با الگوریتم dHash — فاز ۶، قابلیتی که پایتون
 * هرگز نداشت (فقط MD5 دقیق). برخلاف sha256/md5 که با کوچک‌ترین تغییر بایتی
 * کاملاً عوض می‌شن، dHash با فاصله‌ی همینگ کوچک برای تصاویر بصراً مشابه
 * (فشرده‌سازی/ریسایز/واترمارک جزئی متفاوت) امکان تشخیص near-duplicate می‌ده
 * — نه فقط duplicate دقیق. خروجی: رشته‌ی هگزادسیمال ۱۶ کاراکتری (۶۴ بیت).
 */
export async function perceptualHash(buffer: Buffer): Promise<string> {
  const { data } = await sharp(buffer)
    .rotate()
    .grayscale()
    .resize(PHASH_SIZE, PHASH_SIZE - 1, { fit: 'fill' })
    .raw()
    .toBuffer({ resolveWithObject: true })

  let bits = ''
  for (let row = 0; row < PHASH_SIZE - 1; row++) {
    for (let col = 0; col < PHASH_SIZE - 1; col++) {
      const left = data[row * PHASH_SIZE + col]!
      const right = data[row * PHASH_SIZE + col + 1]!
      bits += left > right ? '1' : '0'
    }
  }

  // ۶۴ بیت → ۱۶ کاراکتر هگز
  let hex = ''
  for (let i = 0; i < bits.length; i += 4) {
    hex += parseInt(bits.slice(i, i + 4), 2).toString(16)
  }
  return hex
}

/**
 * فاصله‌ی همینگ بین دو هش ادراکی هگزادسیمال — هر چه کمتر، تصاویر شبیه‌تر.
 * برای dHash ۶۴بیتی: ۰ = یکسان بصری، ≤۵ معمولاً near-duplicate قابل قبول است.
 */
export function hammingDistance(hashA: string, hashB: string): number {
  if (hashA.length !== hashB.length) return Number.POSITIVE_INFINITY
  let distance = 0
  for (let i = 0; i < hashA.length; i++) {
    const diff = parseInt(hashA[i]!, 16) ^ parseInt(hashB[i]!, 16)
    distance += diff.toString(2).split('1').length - 1
  }
  return distance
}
