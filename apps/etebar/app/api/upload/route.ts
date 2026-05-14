import { NextRequest, NextResponse } from 'next/server'
import { createS3Service, BUCKETS } from '@atlas/s3'
import { requireSession } from '@/lib/api-helpers'

/**
 * POST /api/upload
 * آپلود فایل به MinIO/S3
 * 
 * Body: FormData با فیلدهای:
 * - file: فایل
 * - bucket: نام bucket (اختیاری، پیش‌فرض: documents)
 * - folder: پوشه داخل bucket (اختیاری)
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireSession()
    if (!user) {
      return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 401 })
    }

    const formData = await req.formData()
    const file = formData.get('file') as File | null
    const bucketName = (formData.get('bucket') as string) || BUCKETS.DOCUMENTS
    const folder = (formData.get('folder') as string) || ''

    if (!file) {
      return NextResponse.json({ success: false, error: 'فایل ارسال نشده است' }, { status: 400 })
    }

    // بررسی حجم فایل (حداکثر 10MB)
    const maxSize = 10 * 1024 * 1024 // 10MB
    if (file.size > maxSize) {
      return NextResponse.json(
        { success: false, error: 'حجم فایل نباید بیشتر از 10 مگابایت باشد' },
        { status: 400 }
      )
    }

    // تبدیل فایل به Buffer
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // ساخت نام فایل یونیک
    const timestamp = Date.now()
    const randomStr = Math.random().toString(36).substring(2, 8)
    const ext = file.name.split('.').pop() || 'bin'
    const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
    const fileName = folder
      ? `${folder}/${timestamp}-${randomStr}-${safeFileName}`
      : `${timestamp}-${randomStr}-${safeFileName}`

    // آپلود به S3
    const s3 = createS3Service()
    const result = await s3.upload({
      bucket: bucketName,
      fileName,
      file: buffer,
      contentType: file.type || 'application/octet-stream',
      metadata: {
        'uploaded-by': user.id,
        'original-name': file.name,
      },
    })

    return NextResponse.json({
      success: true,
      data: {
        url: `/api/files${result.url}`,
        fileName,
        bucket: bucketName,
        size: file.size,
        contentType: file.type,
      },
    })
  } catch (error) {
    console.error('Upload error:', error)
    return NextResponse.json(
      { success: false, error: 'خطا در آپلود فایل' },
      { status: 500 }
    )
  }
}

/**
 * GET /api/upload/presigned?bucket=invoices&fileName=test.pdf
 * دریافت URL موقت برای آپلود مستقیم از سمت کلاینت
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireSession()
    if (!user) {
      return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const bucket = searchParams.get('bucket') || BUCKETS.DOCUMENTS
    const fileName = searchParams.get('fileName')

    if (!fileName) {
      return NextResponse.json({ success: false, error: 'نام فایل الزامی است' }, { status: 400 })
    }

    const s3 = createS3Service()
    const uploadUrl = await s3.getPresignedUploadUrl({
      bucket,
      fileName,
      expirySeconds: 3600, // 1 hour
    })

    return NextResponse.json({
      success: true,
      data: { uploadUrl, bucket, fileName },
    })
  } catch (error) {
    console.error('Presigned URL error:', error)
    return NextResponse.json(
      { success: false, error: 'خطا در ایجاد URL آپلود' },
      { status: 500 }
    )
  }
}
