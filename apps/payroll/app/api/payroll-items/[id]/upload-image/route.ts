import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db as prisma } from '@/lib/db'
import { createS3Service, BUCKETS } from '@atlas/s3'

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  if (!['SUPER_ADMIN', 'ADMIN'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  try {
    const { id } = await params
    const formData = await req.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      return NextResponse.json({ error: 'فایل الزامی است' }, { status: 400 })
    }

    // Validate file size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: 'حجم فایل نباید بیشتر از 5 مگابایت باشد' }, { status: 400 })
    }

    // Get payroll item with monthlyPayroll info
    const item = await prisma.payrollItem.findUnique({
      where: { id },
      include: {
        monthlyPayroll: {
          select: {
            id: true,
            month: true,
            year: true,
            importMethod: true,
          },
        },
        personnel: {
          select: {
            id: true,
          },
        },
      },
    })

    if (!item) {
      return NextResponse.json({ error: 'فیش حقوقی یافت نشد' }, { status: 404 })
    }

    if (item.monthlyPayroll.importMethod !== 'image') {
      return NextResponse.json(
        { error: 'فقط برای دوره‌های تصویری امکان آپلود تصویر وجود دارد' },
        { status: 400 }
      )
    }

    // Create S3 service
    const s3 = createS3Service({
      endPoint: process.env['MINIO_ENDPOINT'] || 'minio',
      port: parseInt(process.env['MINIO_PORT'] || '9000'),
      useSSL: process.env['MINIO_USE_SSL'] === 'true',
      accessKey: process.env['MINIO_ACCESS_KEY'] || 'minioadmin',
      secretKey: process.env['MINIO_SECRET_KEY'] || 'minioadmin',
    })

    const bucket = BUCKETS.PAYROLL_SLIPS
    await s3.ensureBucket(bucket)

    // Upload to S3
    const buffer = Buffer.from(await file.arrayBuffer())
    const ext = file.name.split('.').pop()
    const fileName = `${item.personnel.id}-${Date.now()}.${ext}`
    const objectPath = `${item.monthlyPayroll.year}/${item.monthlyPayroll.month}/${fileName}`

    await s3.upload({
      bucket,
      fileName: objectPath,
      file: buffer,
      contentType: file.type,
    })

    // Update payroll item with new image URL
    const imageUrl = `/api/assets/${bucket}/${objectPath}`
    await prisma.payrollItem.update({
      where: { id },
      data: { imageUrl },
    })

    return NextResponse.json({
      success: true,
      imageUrl,
    })
  } catch (error) {
    console.error('Upload image error:', error)
    return NextResponse.json(
      { error: 'خطا در آپلود تصویر', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    )
  }
}
