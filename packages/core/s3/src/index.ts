import { Client } from 'minio'
import { Readable } from 'stream'

export interface S3Config {
  endPoint: string
  port?: number
  useSSL?: boolean
  accessKey: string
  secretKey: string
  region?: string
}

export interface UploadOptions {
  bucket: string
  fileName: string
  file: Buffer | Readable
  contentType?: string
  metadata?: Record<string, string>
}

export interface PresignedUrlOptions {
  bucket: string
  fileName: string
  expirySeconds?: number
}

/**
 * سرویس مدیریت فایل‌ها با MinIO/S3
 */
export class S3Service {
  private client: Client

  constructor(config: S3Config) {
    this.client = new Client({
      endPoint: config.endPoint,
      port: config.port,
      useSSL: config.useSSL ?? false,
      accessKey: config.accessKey,
      secretKey: config.secretKey,
      region: config.region,
    })
  }

  /**
   * بررسی وجود bucket و ایجاد در صورت عدم وجود
   */
  async ensureBucket(bucketName: string): Promise<void> {
    const exists = await this.client.bucketExists(bucketName)
    if (!exists) {
      await this.client.makeBucket(bucketName, 'us-east-1')
    }
  }

  /**
   * آپلود فایل
   *
   * مقدارهای `metadata` به‌طور خودکار با `encodeURIComponent` کدگذاری می‌شوند، چون هدرهای HTTP
   * (از جمله `x-amz-meta-*`) فقط ASCII قبول می‌کنند و نام فارسی بدون encode باعث TypeError می‌شود.
   * هنگام خواندن metadata از MinIO/S3، با `decodeURIComponent` رمزگشایی کنید.
   */
  async upload(options: UploadOptions): Promise<{ url: string; etag: string }> {
    await this.ensureBucket(options.bucket)

    const encodedMetadata: Record<string, string> = {}
    if (options.metadata) {
      for (const [key, value] of Object.entries(options.metadata)) {
        encodedMetadata[key] = encodeURIComponent(value)
      }
    }

    const metadata = {
      'Content-Type': options.contentType || 'application/octet-stream',
      ...encodedMetadata,
    }

    const result = await this.client.putObject(
      options.bucket,
      options.fileName,
      options.file,
      undefined,
      metadata
    )

    const url = `/${options.bucket}/${options.fileName}`
    return { url, etag: result.etag }
  }

  /**
   * دانلود فایل
   */
  async download(bucket: string, fileName: string): Promise<Readable> {
    return await this.client.getObject(bucket, fileName)
  }

  /**
   * حذف فایل
   */
  async delete(bucket: string, fileName: string): Promise<void> {
    await this.client.removeObject(bucket, fileName)
  }

  /**
   * دریافت URL موقت برای دانلود (presigned URL)
   */
  async getPresignedUrl(options: PresignedUrlOptions): Promise<string> {
    const expirySeconds = options.expirySeconds || 3600 // 1 hour default
    return await this.client.presignedGetObject(
      options.bucket,
      options.fileName,
      expirySeconds
    )
  }

  /**
   * دریافت URL موقت برای آپلود (presigned URL)
   */
  async getPresignedUploadUrl(options: PresignedUrlOptions): Promise<string> {
    const expirySeconds = options.expirySeconds || 3600
    return await this.client.presignedPutObject(
      options.bucket,
      options.fileName,
      expirySeconds
    )
  }

  /**
   * لیست فایل‌ها در bucket
   */
  async listFiles(bucket: string, prefix?: string): Promise<string[]> {
    const stream = this.client.listObjects(bucket, prefix, true)
    const files: string[] = []

    return new Promise((resolve, reject) => {
      stream.on('data', (obj) => {
        if (obj.name) files.push(obj.name)
      })
      stream.on('end', () => resolve(files))
      stream.on('error', reject)
    })
  }

  /**
   * تنظیم قاعدهٔ انقضای خودکار bucket (card ۱۹ — آرشیو ۷ روزه‌ی صوت).
   * Idempotent: همیشه دقیقاً یک قاعده با `ID` ثابت (`expire-<days>d`) و
   * `Filter: { Prefix: '' }` (کل bucket) جایگزین هر قاعده‌ی قبلی می‌شود —
   * فراخوانی تکراری (هر بار استارت سرویس) یک قاعده‌ی تکراری نمی‌سازد.
   */
  async setBucketExpiration(bucketName: string, days: number): Promise<void> {
    await this.ensureBucket(bucketName)
    await this.client.setBucketLifecycle(bucketName, {
      Rule: [
        {
          ID: `expire-${days}d`,
          Status: 'Enabled',
          Filter: { Prefix: '' },
          Expiration: { Days: days },
        },
      ],
    })
  }

  /**
   * بررسی سلامت سرویس
   */
  async healthCheck(): Promise<boolean> {
    try {
      await this.client.listBuckets()
      return true
    } catch {
      return false
    }
  }
}

/**
 * ایجاد instance از S3Service با تنظیمات از environment
 */
export function createS3Service(config?: S3Config): S3Service {
  const finalConfig: S3Config = config || {
    endPoint: process.env['S3_ENDPOINT'] || 'localhost',
    port: parseInt(process.env['S3_PORT'] || '9000'),
    useSSL: process.env['S3_USE_SSL'] === 'true',
    accessKey: process.env['S3_ACCESS_KEY'] || 'minioadmin',
    secretKey: process.env['S3_SECRET_KEY'] || 'minioadmin',
    region: process.env['S3_REGION'] || 'us-east-1',
  }

  return new S3Service(finalConfig)
}

/**
 * نام bucketهای استاندارد
 */
export const BUCKETS = {
  INVOICES: 'invoices',           // فاکتورهای فروشگاه
  CONTRACTS: 'contracts',         // قراردادها
  DOCUMENTS: 'documents',         // اسناد عمومی
  PERSONNEL_DOCS: 'personnel',    // مدارک پرسنل
  SUPPLIER_DOCS: 'suppliers',     // مدارک تأمین‌کننده
  PAYROLL_SLIPS: 'payroll-assets', // فیش‌های حقوقی
  LAWYER_PHOTOS: 'lawyer-photos',  // عکس پرسنلی رزومه‌ی وکلا (وکیل یار)
  LETTERHEADS: 'letterheads',      // سربرگ اختصاصی و مهر وکالت (وکیل یار، S1-J)
  PRODUCT_IMAGES: 'product-images', // تصویر کالا و لوگوی برند — بازار، فاز ۲۷
} as const

// Re-exported after `createS3Service` above so the circular import from `./upload-helpers`
// (card 31, BRB-M3) resolves against a module object that already has `createS3Service` set,
// rather than depending only on the lazy-getter semantics of `export ... from`.
export {
  putDataUrlObject,
  putFileObject,
  presignedGetUrl,
  type PutDataUrlObjectOptions,
  type PutFileObjectOptions,
  type PresignedGetUrlOptions,
} from './upload-helpers'
