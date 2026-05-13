import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { importAndValidateExcelData, type ColumnMapping } from '@atlas/excel-import'
import { z } from 'zod'
import { EmploymentType, PermanentType, Gender, ImportStatus } from '@prisma/etebar-client'

const personnelImportSchema = z.object({
  personnelCode: z.string().optional().nullable(),
  nationalCode: z.string().optional().nullable(),
  firstName: z.string().min(1, 'نام الزامی است'),
  lastName: z.string().min(1, 'نام خانوادگی الزامی است'),
  fatherName: z.string().optional().nullable(),
  mobile: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  email: z.string().email('ایمیل نامعتبر است').optional().nullable(),
  position: z.string().optional().nullable(),
  employmentType: z.string().optional().nullable(),
  permanentType: z.string().optional().nullable(),
  workCity: z.string().optional().nullable(),
  bankName: z.string().optional().nullable(),
  bankAccount: z.string().optional().nullable(),
  shebaNumber: z.string().optional().nullable(),
  cardNumber: z.string().optional().nullable(),
})

export async function POST(req: NextRequest) {
  try {
    const startTime = Date.now()
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'غیرمجاز' }, { status: 401 })
    }

    // بررسی نقش کاربر
    const user = await db.user.findUnique({
      where: { id: session.user.id },
      select: { role: true, organizationId: true },
    })

    if (!user || !['SUPER_ADMIN', 'ADMIN', 'OPERATOR'].includes(user.role)) {
      return NextResponse.json(
        { error: 'شما دسترسی لازم برای این عملیات را ندارید' },
        { status: 403 }
      )
    }

    // برای SUPER_ADMIN از هدر می‌خوانیم، برای بقیه از user record
    let organizationId: string | null = null
    
    if (user.role === 'SUPER_ADMIN') {
      organizationId = req.headers.get('x-organization-id')
      if (!organizationId) {
        return NextResponse.json(
          { error: 'لطفاً سازمان را انتخاب کنید' },
          { status: 400 }
        )
      }
    } else {
      organizationId = user.organizationId
      if (!organizationId) {
        return NextResponse.json(
          { error: 'سازمان یافت نشد' },
          { status: 400 }
        )
      }
    }

    // اطمینان از وجود سازمان
    const orgExists = await db.organization.findUnique({
      where: { id: organizationId },
    })
    
    if (!orgExists) {
      return NextResponse.json(
        { error: 'سازمان یافت نشد' },
        { status: 400 }
      )
    }

    const formData = await req.formData()
    const file = formData.get('file') as File
    const mappingsStr = formData.get('mappings') as string
    const startRowStr = formData.get('startRow') as string

    if (!file) {
      return NextResponse.json({ error: 'فایل یافت نشد' }, { status: 400 })
    }

    const mappings: Record<number, string> = JSON.parse(mappingsStr)
    const startRow = parseInt(startRowStr, 10)
    const fileSize = file.size

    // تبدیل mappings به ColumnMapping[]
    const columnMappings: ColumnMapping[] = Object.entries(mappings)
      .filter(([_, dbField]) => dbField && dbField !== '__SKIP__')
      .map(([colIndex, dbField]) => ({
        excelColumnIndex: parseInt(colIndex, 10),
        dbField,
        transform: (value: any) => {
          // تبدیل مقادیر خالی به null
          if (value === null || value === undefined || value === '') {
            return null
          }
          return value
        },
      }))

    // خواندن و اعتبارسنجی داده‌ها
    const buffer = Buffer.from(await file.arrayBuffer())
    const result = await importAndValidateExcelData(
      buffer,
      {
        mappings: columnMappings,
        startRow,
      },
      personnelImportSchema
    )

    // وارد کردن داده‌های معتبر به دیتابیس
    const createdPersonnel = []
    const errors: Array<{ row: number; data: any; message: string }> = []
    
    for (const data of result.data) {
      try {
        const personnel = await db.personnel.create({
          data: {
            organizationId,
            personnelCode: data.personnelCode,
            nationalCode: data.nationalCode,
            firstName: data.firstName,
            lastName: data.lastName,
            fatherName: data.fatherName,
            mobile: data.mobile,
            phone: data.phone,
            email: data.email,
            position: data.position,
            employmentType: data.employmentType as EmploymentType | null,
            permanentType: data.permanentType as PermanentType | null,
            workCity: data.workCity,
            bankName: data.bankName,
            bankAccount: data.bankAccount,
            shebaNumber: data.shebaNumber,
            cardNumber: data.cardNumber,
          },
        })
        createdPersonnel.push(personnel)
      } catch (error: any) {
        let errorMessage = 'خطا در ذخیره'
        
        // بررسی خطای unique constraint
        if (error.code === 'P2002') {
          const target = error.meta?.target
          if (target?.includes('personnelCode')) {
            errorMessage = `کد پرسنلی تکراری: ${data.personnelCode}`
          } else if (target?.includes('nationalCode')) {
            errorMessage = `کد ملی تکراری: ${data.nationalCode}`
          } else if (target?.includes('mobile')) {
            errorMessage = `موبایل تکراری: ${data.mobile}`
          } else {
            errorMessage = 'اطلاعات تکراری'
          }
        } else {
          errorMessage = error.message || 'خطای نامشخص'
        }
        
        errors.push({
          row: result.data.indexOf(data) + startRow,
          data,
          message: errorMessage,
        })
      }
    }
    
    const processedAt = new Date()
    const duration = Date.now() - startTime

    // ثبت ImportLog
    const importLog = await db.importLog.create({
      data: {
        organizationId,
        type: 'PERSONNEL',
        fileName: file.name,
        fileSize,
        status: errors.length === 0 ? ImportStatus.COMPLETED : ImportStatus.FAILED,
        uploadedById: session.user.id,
        processedAt,
        totalRows: result.data.length,
        successCount: createdPersonnel.length,
        failureCount: errors.length,
        summary: {
          duration,
          startRow,
          mappings,
        },
        errors: errors.length > 0 ? errors : null,
      },
    })

    return NextResponse.json({
      successCount: createdPersonnel.length,
      failureCount: errors.length,
      importLogId: importLog.id,
    })
  } catch (error: any) {
    console.error('Bulk import error:', error)
    return NextResponse.json(
      { error: error.message || 'خطای سرور' },
      { status: 500 }
    )
  }
}
