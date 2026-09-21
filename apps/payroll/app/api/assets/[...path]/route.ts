import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { createS3Service } from '@atlas/s3'
import { authOptions } from '@/lib/auth'
import { db as prisma } from '@/lib/db'
import { getPersonnelSession } from '@/lib/auth-personnel'

const CONTENT_TYPES: Record<string, string> = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
}

/**
 * مجوز دسترسی به فایل فیش: فقط مدیران داشبورد (ORGANIZATION_ADMIN فقط برای پیمان‌های خودش)
 * و خودِ پرسنلی که فیش متعلق به اوست. فایل باید به یک PayrollItem وصل باشد.
 */
async function canAccess(req: NextRequest, assetUrl: string): Promise<'ok' | 'unauthorized' | 'notFound'> {
  const adminSession = await getServerSession(authOptions)
  if (adminSession?.user) {
    const item = await prisma.payrollItem.findFirst({
      where: { imageUrl: assetUrl },
      select: { monthlyPayroll: { select: { contract: { select: { managerUserId: true } } } } },
    })
    if (!item) return 'notFound'
    if (
      adminSession.user.role === 'ORGANIZATION_ADMIN' &&
      item.monthlyPayroll.contract.managerUserId !== adminSession.user.id
    ) {
      return 'notFound'
    }
    return 'ok'
  }

  const personnelSession = await getPersonnelSession(req)
  if (personnelSession) {
    const item = await prisma.payrollItem.findFirst({
      where: { imageUrl: assetUrl, personnelId: personnelSession.personnelId },
      select: { id: true },
    })
    return item ? 'ok' : 'notFound'
  }

  return 'unauthorized'
}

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

    const access = await canAccess(req, `/api/assets/${bucket}/${fileName}`)
    if (access === 'unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    if (access === 'notFound') {
      return NextResponse.json({ error: 'File not found' }, { status: 404 })
    }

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
    const ext = fileName.split('.').pop()?.toLowerCase() ?? ''
    const contentType = CONTENT_TYPES[ext] ?? 'application/octet-stream'

    // تبدیل stream به buffer
    const chunks: Buffer[] = []
    for await (const chunk of stream) {
      chunks.push(chunk)
    }
    const buffer = Buffer.concat(chunks)

    return new NextResponse(buffer, {
      headers: {
        'Content-Type': contentType,
        // فیش حقوقی نباید در کش مشترک (پروکسی/CDN) ذخیره شود
        'Cache-Control': 'private, max-age=3600',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch (error) {
    console.error('Asset fetch error:', error)
    return NextResponse.json({ error: 'File not found' }, { status: 404 })
  }
}
