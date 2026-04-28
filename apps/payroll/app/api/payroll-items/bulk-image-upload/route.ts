import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db as prisma } from '@/lib/db'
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
  const monthlyPayrollId = formData.get('monthlyPayrollId') as string
  const files = formData.getAll('files') as File[]

  if (!monthlyPayrollId || files.length === 0) {
    return NextResponse.json(
      { error: 'monthlyPayrollId و حداقل یک فایل الزامی هستند' },
      { status: 400 }
    )
  }

  // Get monthly payroll info
  const monthlyPayroll = await prisma.monthlyPayroll.findUnique({
    where: { id: monthlyPayrollId },
    include: {
      contract: true,
      payrollItems: {
        include: {
          personnel: {
            select: { id: true, nationalCode: true, personnelCode: true, firstName: true, lastName: true }
          }
        }
      }
    }
  })

  if (!monthlyPayroll) {
    return NextResponse.json({ error: 'حقوق ماهانه یافت نشد' }, { status: 404 })
  }

  // Check access
  if (
    session.user.role === 'ORGANIZATION_ADMIN' &&
    monthlyPayroll.contract.managerUserId !== session.user.id
  ) {
    return NextResponse.json({ error: 'شما دسترسی به این پیمان ندارید' }, { status: 403 })
  }

  const results: BulkDetail[] = []

  for (const file of files) {
    try {
      if (!validateFileSize(file)) {
        results.push({ fileName: file.name, status: 'failed', message: 'حجم فایل بیش از 10 مگابایت است' })
        continue
      }

      const identifier = extractIdentifierFromFileName(file.name)
      const payrollItem = monthlyPayroll.payrollItems.find(
        (item) => item.personnel.nationalCode === identifier || item.personnel.personnelCode === identifier
      )

      if (!payrollItem) {
        results.push({ fileName: file.name, status: 'unassigned', message: 'پرسنلی با این شناسه در این ماه یافت نشد' })
        continue
      }

      // Check if already has image
      if (payrollItem.imageUrl) {
        results.push({ 
          fileName: file.name, 
          status: 'failed', 
          message: 'تصویر فیش این پرسنل قبلاً آپلود شده است',
          personnelName: `${payrollItem.personnel.firstName} ${payrollItem.personnel.lastName}`
        })
        continue
      }

      // Upload file
      const uploadResult = await saveUploadedFile(
        file, 
        monthlyPayroll.contract.id, 
        monthlyPayroll.year, 
        monthlyPayroll.month
      )

      // Update PayrollItem with imageUrl
      await prisma.payrollItem.update({
        where: { id: payrollItem.id },
        data: { imageUrl: uploadResult.filePath, filePath: uploadResult.filePath }
      })


      results.push({
        fileName: file.name,
        status: 'success',
        personnelName: `${payrollItem.personnel.firstName} ${payrollItem.personnel.lastName}`,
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
