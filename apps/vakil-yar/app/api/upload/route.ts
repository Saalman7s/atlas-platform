// Source: apps/etebar/app/api/upload/route.ts (منطق یکسان، فقط requireAuth از این اپ)
// انشعاب امنیتی نسبت به مبدأ: کلید فایل حالا از crypto.randomUUID() ساخته می‌شود، نه
// Date.now()+Math.random().toString(36) — آن ترکیب هم قابل‌حدس بود (Math.random امن
// نیست) و هم نام اصلی فایل را داخل کلید می‌گذاشت (مثلاً «...-mohr.png»)، که حدس‌زدن
// آدرس فایل مؤسسه‌ی دیگر (سربرگ/مهر) را عملی می‌کرد. نام اصلی دیگر وارد کلید نمی‌شود —
// فقط به‌عنوان متادیتای S3 (`original-name`) برای ردیابی/دیباگ نگه داشته می‌شود.
import { NextRequest, NextResponse } from 'next/server'
import crypto from 'node:crypto'
import { createS3Service, BUCKETS } from '@atlas/s3'
import { requireAuth } from '@/lib/current-user'

// باکت‌هایی که این اپ واقعاً از آن‌ها استفاده می‌کند — allow-list عمدی تا این
// endpoint نتواند به هر باکت دلخواهی (حتی باکت‌های اپ‌های دیگر مثل contracts/
// payroll-assets) بنویسد یا آن را در MinIO بسازد (S3Service.upload خودش
// ensureBucket صدا می‌زند).
const ALLOWED_BUCKETS: readonly string[] = [BUCKETS.LAWYER_PHOTOS, BUCKETS.LETTERHEADS, BUCKETS.DOCUMENTS]

/** پیشوند/زیرپوشه‌ی امن — بدون `..`/`/` مطلق تا کلید نهایی از باکت خودش خارج نشود. */
function sanitizeFolder(folder: string): string {
  return folder
    .split('/')
    .map((segment) => segment.replace(/[^a-zA-Z0-9_-]/g, ''))
    .filter((segment) => segment.length > 0 && segment !== '.' && segment !== '..')
    .join('/')
}

function safeExtension(fileName: string): string {
  const ext = fileName.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') ?? ''
  return ext.length > 0 && ext.length <= 10 ? ext : ''
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth()

    const formData = await req.formData()
    const file = formData.get('file') as File | null
    const requestedBucket = (formData.get('bucket') as string) || BUCKETS.DOCUMENTS
    const rawFolder = (formData.get('folder') as string) || ''

    if (!ALLOWED_BUCKETS.includes(requestedBucket)) {
      return NextResponse.json({ success: false, error: 'باکت نامعتبر است' }, { status: 400 })
    }
    const bucketName = requestedBucket
    const folder = sanitizeFolder(rawFolder)

    if (!file) {
      return NextResponse.json({ success: false, error: 'فایل ارسال نشده است' }, { status: 400 })
    }

    const maxSize = 5 * 1024 * 1024 // 5MB
    if (file.size > maxSize) {
      return NextResponse.json(
        { success: false, error: 'حجم فایل نباید بیشتر از ۵ مگابایت باشد' },
        { status: 400 }
      )
    }

    if (bucketName === BUCKETS.LAWYER_PHOTOS && !file.type.startsWith('image/')) {
      return NextResponse.json({ success: false, error: 'فقط فایل تصویری مجاز است' }, { status: 400 })
    }

    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    const ext = safeExtension(file.name)
    const baseName = `${crypto.randomUUID()}${ext ? `.${ext}` : ''}`
    const fileName = folder ? `${folder}/${baseName}` : baseName

    const s3 = createS3Service()
    const result = await s3.upload({
      bucket: bucketName,
      fileName,
      file: buffer,
      contentType: file.type || 'application/octet-stream',
      metadata: { 'uploaded-by': user.id, 'original-name': file.name },
    })

    // عکس پرسنلی رزومه از مسیر عمومی برمی‌گردد تا صفحه‌ی رزومه هرگز به مسیر
    // خصوصی/پشت‌سشن اشاره نکند (رجوع به app/api/public/files/[...path]/route.ts) —
    // بقیه‌ی باکت‌ها (letterheads, ...) همچنان از مسیر خصوصی برمی‌گردند.
    const urlPrefix = bucketName === BUCKETS.LAWYER_PHOTOS ? '/api/public/files' : '/api/files'

    return NextResponse.json({
      success: true,
      data: {
        url: `${urlPrefix}${result.url}`,
        fileName,
        bucket: bucketName,
        size: file.size,
        contentType: file.type,
      },
    })
  } catch (error) {
    console.error('Upload error:', error)
    return NextResponse.json({ success: false, error: 'خطا در آپلود فایل' }, { status: 500 })
  }
}
