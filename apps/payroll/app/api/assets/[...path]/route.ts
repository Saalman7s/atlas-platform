import { NextRequest, NextResponse } from 'next/server'
import { createS3Service } from '@atlas/s3'

/**
 * Proxy برای دسترسی به فایل‌های MinIO
 * مسیر: /api/assets/{bucket}/{path}
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  try {
    const params = await context.params
    const path = params.path
    
    if (!path || path.length < 2) {
      return NextResponse.json({ error: 'Invalid path' }, { status: 400 })
    }

    const bucket = path[0]
    const fileName = path.slice(1).join('/')

    // ایجاد S3 service
    const s3 = createS3Service({
      endPoint: process.env['MINIO_ENDPOINT'] || 'minio',
      port: parseInt(process.env['MINIO_PORT'] || '9000'),
      useSSL: process.env['MINIO_USE_SSL'] === 'true',
      accessKey: process.env['MINIO_ACCESS_KEY'] || 'minioadmin',
      secretKey: process.env['MINIO_SECRET_KEY'] || 'minioadmin',
    })

    // دانلود فایل از MinIO
    const stream = await s3.download(bucket, fileName)

    // تشخیص content type از روی پسوند
    const ext = fileName.split('.').pop()?.toLowerCase()
    const contentType = ext === 'pdf' ? 'application/pdf' : `image/${ext}`

    // تبدیل stream به buffer
    const chunks: Buffer[] = []
    for await (const chunk of stream) {
      chunks.push(chunk)
    }
    const buffer = Buffer.concat(chunks)

    return new NextResponse(buffer, { headers: { 'Content-Type': contentType } })
  } catch (error) {
    console.error('Asset fetch error:', error)
    return NextResponse.json({ error: 'File not found' }, { status: 404 })
  }
}
