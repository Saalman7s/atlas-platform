import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@etebar/database'
import { saveUploadedFile, validateFileSize, extractIdentifierFromFileName } from '@/lib/upload'

interface BulkDetail {
  fileName: string
  status: 'success' | 'failed' | 'unassigned'
  message?: string
  personnelName?: string
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  if (!['SUPER_ADMIN', 'ADMIN', 'ORGANIZATION_ADMIN'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const formData = await req.formData()
  const contractId = formData.get('contractId') as string
  const month = parseInt(formData.get('month') as string)
  const year = parseInt(formData.get('year') as string)
  const files = formData.getAll('files') as File[]

  if (!contractId || !month || !year || files.length === 0) {
    return NextResponse.json(
      { error: 'contractId، month، year و حداقل یک فایل الزامی هستند' },
      { status: 400 }
    )
  }

  if (month < 1 || month > 12) {
    return NextResponse.json({ error: 'ماه باید بین ۱ تا ۱۲ باشد' }, { status: 400 })
  }

  const contract = await prisma.payrollContract.findUnique({ where: { id: contractId } })
  if (!contract) return NextResponse.json({ error: 'پیمان یافت نشد' }, { status: 404 })

  if (
    session.user.role === 'ORGANIZATION_ADMIN' &&
    contract.managerUserId !== session.user.id
  ) {
    return NextResponse.json({ error: 'شما دسترسی به این پیمان ندارید' }, { status: 403 })
  }

  const personnelList = await prisma.payrollPersonnel.findMany({
    where: { contractId, isActive: true },
    select: { id: true, nationalCode: true, personnelCode: true, firstName: true, lastName: true },
  })

  const results: BulkDetail[] = []

  for (const file of files) {
    try {
      if (!validateFileSize(file)) {
        results.push({ fileName: file.name, status: 'failed', message: 'حجم فایل بیش از 10 مگابایت است' })
        continue
      }

      const identifier = extractIdentifierFromFileName(file.name)
      const personnel = personnelList.find(
        (p) => p.nationalCode === identifier || p.personnelCode === identifier
      )

      if (!personnel) {
        results.push({ fileName: file.name, status: 'unassigned', message: 'پرسنلی با این شناسه یافت نشد' })
        continue
      }

      const existing = await prisma.payslip.findUnique({
        where: { personnelId_month_year: { personnelId: personnel.id, month, year } },
      })
      if (existing) {
        results.push({ fileName: file.name, status: 'failed', message: 'فیش این ماه قبلاً ثبت شده است' })
        continue
      }

      const uploadResult = await saveUploadedFile(file, contractId, year, month)

      await prisma.payslip.create({
        data: {
          personnelId: personnel.id,
          month,
          year,
          fileUrl: uploadResult.filePath,
          fileType: uploadResult.fileType,
          uploadedById: session.user.id,
          uploadType: 'bulk',
          status: 'success',
        },
      })

      results.push({
        fileName: file.name,
        status: 'success',
        personnelName: `${personnel.firstName} ${personnel.lastName}`,
      })
    } catch (err: unknown) {
      results.push({
        fileName: file.name,
        status: 'failed',
        message: err instanceof Error ? err.message : 'خطای ناشناخته',
      })
    }
  }

  return NextResponse.json({
    success: true,
    summary: {
      total: results.length,
      success: results.filter((r) => r.status === 'success').length,
      failed: results.filter((r) => r.status === 'failed').length,
      unassigned: results.filter((r) => r.status === 'unassigned').length,
    },
    details: results,
  })
}
