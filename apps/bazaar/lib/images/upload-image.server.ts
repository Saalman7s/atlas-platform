// فاز ۲۷ کارت ۱۴ (Q14=الف تصویر کالا، Q8=ب لوگوی برند همان مکانیزم) — بخش مشترک آپلود/حذف/
// تفسیر کلید تصویر در S3/MinIO. چیزی خاص «کالا»ی بازار این‌جا نیست عمداً — کارت ۱۵
// (لوگوی برند) همین توابع را با kind: 'brand' صدا می‌زند، چون `../PACK.md` و این کارت
// صریح می‌گویند: بخش مشترک این‌جا، چیز بازار-محصول‌محور هیچ‌جا در `packages/core/s3`.
//
// ساخت کلید: `<organizationId>/<kind>/<entityId>-<timestamp>.<ext>` — سازمان همیشه **اولین
// بخش** کلید است، پس بررسی مالکیت در مسیر سرو (`parseImageKey` + یک مقایسهٔ رشته‌ای با
// سازمان فعال کاربر) است، نه یک کوئری دیتابیس برای هر درخواست تصویر.
import { BUCKETS, createS3Service } from '@atlas/s3'

export type ImageKind = 'product' | 'brand'

/** کالا/برند عکس است، نه سند — فرمت محدود به سه نوع رایج وب. */
const ALLOWED_CONTENT_TYPES: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpeg',
  'image/webp': 'webp',
}

/** ۲ مگابایت — عکس کالا، نه یک مدرک اسکن‌شده (مثل آپلود عمومی ۱۰ مگابایتی اعتبار). */
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024

export interface UploadImageInput {
  organizationId: string
  kind: ImageKind
  entityId: string
  file: File
}

export interface ParsedImageKey {
  organizationId: string
  kind: ImageKind
  entityId: string
}

/** پیام فارسی برای کاربر نهایی — route آن را با ۴۲۲ برمی‌گرداند، نه ۵۰۰. */
export class ImageValidationError extends Error {}

/**
 * آپلود تصویر در باکت مشترک `product-images` (یک bucket برای کالا و برند هر دو —
 * جداسازی با `kind` در خود کلید است، نه باکت جدا). کلید ساخته‌شده را برمی‌گرداند؛
 * نوشتن آن در ستون دیتابیس (`Product.imageKey` / برند) کار فراخوان است.
 */
export async function uploadImage(input: UploadImageInput): Promise<string> {
  const ext = ALLOWED_CONTENT_TYPES[input.file.type]
  if (!ext) {
    throw new ImageValidationError('فرمت تصویر باید PNG، JPEG یا WebP باشد')
  }
  if (input.file.size > MAX_IMAGE_BYTES) {
    throw new ImageValidationError('حجم تصویر نباید بیشتر از ۲ مگابایت باشد')
  }

  const buffer = Buffer.from(await input.file.arrayBuffer())
  const timestamp = Date.now()
  const key = `${input.organizationId}/${input.kind}/${input.entityId}-${timestamp}.${ext}`

  const s3 = createS3Service()
  await s3.ensureBucket(BUCKETS.PRODUCT_IMAGES)
  await s3.upload({
    bucket: BUCKETS.PRODUCT_IMAGES,
    fileName: key,
    file: buffer,
    contentType: input.file.type,
  })

  return key
}

/**
 * حذف شیء از S3. فراخوان مسئول ترتیب است: کارت می‌خواهد «روی جایگزینی، شیء قبلی بعد
 * از موفقیت به‌روزرسانی ردیف حذف شود» — یعنی این تابع بعد از commit دیتابیس صدا زده
 * می‌شود، نه قبلش (وگرنه یک خطای دیتابیس بعد از حذف فایل، تصویر را بی‌برگشت گم می‌کرد).
 */
export async function deleteImage(key: string): Promise<void> {
  const s3 = createS3Service()
  await s3.delete(BUCKETS.PRODUCT_IMAGES, key)
}

// سازمان و نوع همیشه بخش اول/دوم‌اند؛ entityId خودش UUID است (خط‌تیره‌دار) پس به‌جای
// split روی '-', آخرین «-عدد» پیش از پسوند را با regex غیرحریص/لنگرشده جدا می‌کنیم —
// greedy group اول هرچه می‌تواند می‌بلعد و فقط برای برآوردن «-رقم‌ها.پسوند» در انتها
// برمی‌گردد، یعنی همیشه آخرین timestamp عددی را درست تشخیص می‌دهد، نه یک خط‌تیرهٔ
// داخلی UUID را.
const IMAGE_KEY_PATTERN = /^([^/]+)\/(product|brand)\/(.+)-\d+\.[a-z0-9]+$/

/**
 * کلید را بدون دیتابیس تفسیر می‌کند. ورودی نامعتبر (الگو مطابقت نداشت) ⇒ `null`، نه
 * throw — مسیر سرو این را «۴۰۰ مسیر نامعتبر» می‌خواند، مالکیت (۴۰۳) یک مرحلهٔ جداست.
 */
export function parseImageKey(key: string): ParsedImageKey | null {
  const match = IMAGE_KEY_PATTERN.exec(key)
  if (!match) return null
  const [, organizationId, kind, entityId] = match
  return { organizationId, kind: kind as ImageKind, entityId }
}
