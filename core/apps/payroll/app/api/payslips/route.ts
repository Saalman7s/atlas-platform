import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@etebar/database'
import { saveUploadedFile, validateFileSize } from '@/lib/upload'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const personnelId = searchParams.get('personnelId')
  const year = searchParams.get('year') ? parseInt(searchParams.get('year')!) : undefined
  const month = searchParams.get('month') ? parseInt(searchParams.get('month')!) : undefined

  const payslips = await prisma.payslip.findMany({
    where: {
      ...(personnelId && { personnelId }),
      ...(year && { year }),
      ...(month && { month }),
    },
    include: {
      personnel: { select: { id: true, firstName: true, lastName: true, nationalCode: true } },
      uploadedBy: { select: { id: true, name: true } },
    },
    orderBy: [{ year: 'desc' }, { month: 'desc' }],
  })

  return NextResponse.json({ success: true, data: payslips })
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  if (!['SUPER_ADMIN', 'ADMIN', 'ORGANIZATION_ADMIN'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const formData = await req.formData()
  const personnelId = formData.get('personnelId') as string
  const month = parseInt(formData.get('month') as string)
  const year = parseInt(formData.get('year') as string)
  const file = formData.get('file') as File | null

  if (!personnelId || !month || !year || !file) {
    return NextResponse.json({ error: 'personnelId، month، year و file الزامی هستند' }, { status: 400 })
  }

  if (month < 1 || month > 12) {
    return NextResponse.json({ error: 'ماه باید بین ۱ تا ۱۲ باشد' }, { status: 400 })
  }

  if (!validateFileSize(file)) {
    return NextResponse.json({ error: 'حجم فایل بیش از 10 مگابایت است' }, { status: 400 })
  }

  const personnel = await prisma.payrollPersonnel.findUnique({
    where: { id: personnelId },
    select: { id: true, contractId: true },
  })
  if (!personnel) return NextResponse.json({ error: 'پرسنل یافت نشد' }, { status: 404 })

  const existing = await prisma.payslip.findUnique({
    where: { personnelId_month_year: { personnelId, month, year } },
  })
  if (existing) {
    return NextResponse.json({ error: 'فیش این ماه قبلاً ثبت شده است' }, { status: 409 })
  }

  const uploadResult = await saveUploadedFile(file, personnel.contractId, year, month)

  const payslip = await prisma.payslip.create({
    data: {
      personnelId,
      month,
      year,
      fileUrl: uploadResult.filePath,
      fileType: uploadResult.fileType,
      uploadedById: session.user.id,
      uploadType: 'single',
      status: 'success',
    },
  })

  return NextResponse.json({ success: true, data: payslip }, { status: 201 })
}
