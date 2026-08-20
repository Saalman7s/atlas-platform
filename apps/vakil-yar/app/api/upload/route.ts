// Source: apps/etebar/app/api/upload/route.ts (منطق یکسان، فقط requireAuth از این اپ)
import { NextRequest, NextResponse } from 'next/server'
import { createS3Service, BUCKETS } from '@atlas/s3'
import { requireAuth } from '@/lib/current-user'

/**
 * POST /api/upload
 * آپلود فایل به MinIO/S3 — مصرف‌کننده: هوک useS3FileUpload از @atlas/ui
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth()

    const formData = await req.formData()
    const file = formData.get('file') as File | null
    const bucketName = (formData.get('bucket') as string) || BUCKETS.DOCUMENTS
    const folder = (formData.get('folder') as string) || ''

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

    const timestamp = Date.now()
    const randomStr = Math.random().toString(36).substring(2, 8)
    const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
    const fileName = folder
      ? `${folder}/${timestamp}-${randomStr}-${safeFileName}`
      : `${timestamp}-${randomStr}-${safeFileName}`

    const s3 = createS3Service()
    const result = await s3.upload({
      bucket: bucketName,
      fileName,
      file: buffer,
      contentType: file.type || 'application/octet-stream',
      metadata: { 'uploaded-by': user.id, 'original-name': file.name },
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
    return NextResponse.json({ success: false, error: 'خطا در آپلود فایل' }, { status: 500 })
  }
}
