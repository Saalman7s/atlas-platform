// Source: apps/etebar/app/api/files/[...path]/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { createS3Service } from '@atlas/s3'

/**
 * GET /api/files/[bucket]/[...path]
 * دریافت فایل از MinIO/S3 — عکس پرسنلی رزومه از همین مسیر public قابل مشاهده است.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path } = await params

    if (!path || path.length < 2) {
      return NextResponse.json({ error: 'مسیر فایل نامعتبر است' }, { status: 400 })
    }

    const bucket = path[0]
    const fileName = path.slice(1).join('/')

    const s3 = createS3Service()
    const stream = await s3.download(bucket, fileName)

    const chunks: Buffer[] = []
    for await (const chunk of stream) {
      chunks.push(Buffer.from(chunk))
    }
    const buffer = Buffer.concat(chunks)

    const ext = fileName.split('.').pop()?.toLowerCase()
    const contentTypeMap: Record<string, string> = {
      pdf: 'application/pdf',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      gif: 'image/gif',
      webp: 'image/webp',
      svg: 'image/svg+xml',
    }
    const contentType = contentTypeMap[ext || ''] || 'application/octet-stream'

    return new NextResponse(buffer, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    })
  } catch (error) {
    console.error('File download error:', error)
    return NextResponse.json({ error: 'فایل یافت نشد' }, { status: 404 })
  }
}
