import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { importAndValidateExcelData, type ColumnMapping } from '@atlas/excel-import'
import { z } from 'zod'

// Schema برای اعتبارسنجی داده‌های پرسنل
const personnelImportSchema = z.object({
  firstName: z.preprocess(
    (val) => val != null ? String(val).trim() : '',
    z.string().min(1, 'نام الزامی است')
  ),
  lastName: z.preprocess(
    (val) => val != null ? String(val).trim() : '',
    z.string().min(1, 'نام خانوادگی الزامی است')
  ),
  nationalCode: z.preprocess(
    (val) => val != null ? String(val).trim() : '',
    z.string().min(10, 'کد ملی باید 10 رقم باشد').max(10, 'کد ملی باید 10 رقم باشد')
  ),
  mobile: z.preprocess(
    (val) => val != null ? String(val).trim() : '',
    z.string().regex(/^09\d{9}$/, 'موبایل باید با 09 شروع شود و 11 رقم باشد')
  ),
  personnelCode: z.preprocess(
    (val) => val != null ? String(val).trim() : '',
    z.string().min(1, 'کد پرسنلی الزامی است')
  ),
  joinDate: z.preprocess(
    (val) => {
      if (!val) return null
      // اگر تاریخ شمسی است (1402/01/01)
      if (typeof val === 'string' && val.includes('/')) {
        const parts = val.split('/')
        if (parts.length === 3) {
          // تبدیل ساده - فقط برای نمونه، در واقعیت باید از کتابخانه تبدیل تاریخ استفاده شود
          const year = parseInt(parts[0])
          const month = parseInt(parts[1])
          const day = parseInt(parts[2])
          // تبدیل تقریبی شمسی به میلادی (سال + 621)
          return new Date(year + 621, month - 1, day).toISOString()
        }
      }
      return val
    },
    z.string().transform(v => new Date(v))
  ),
  leaveDate: z.preprocess(
    (val) => {
      if (!val || val === '' || val === null || val === undefined) return null
      // اگر تاریخ شمسی است
      if (typeof val === 'string' && val.includes('/')) {
        const parts = val.split('/')
        if (parts.length === 3) {
          const year = parseInt(parts[0])
          const month = parseInt(parts[1])
          const day = parseInt(parts[2])
          return new Date(year + 621, month - 1, day).toISOString()
        }
      }
      return val
    },
    z.string().transform(v => new Date(v)).optional().nullable()
  ),
})

export async function POST(req: NextRequest) {
  try {
    const startTime = Date.now()
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return NextResponse.json({ error: 'غیرمجاز' }, { status: 401 })
    }

    const formData = await req.formData()
    const file = formData.get('file') as File
    const mappingsStr = formData.get('mappings') as string
    const startRowStr = formData.get('startRow') as string
    const sheetName = formData.get('sheetName') as string | null
    const sheetIndexStr = formData.get('sheetIndex') as string | null
    const importMode = (formData.get('importMode') as string) || 'CREATE' // CREATE | UPDATE | UPSERT
    const overwriteExisting = formData.get('overwriteExisting') === 'true'
    const contractId = formData.get('contractId') as string

    if (!file) {
      return NextResponse.json({ error: 'فایل یافت نشد' }, { status: 400 })
    }

    if (!contractId) {
      return NextResponse.json({ error: 'پیمان انتخاب نشده است' }, { status: 400 })
    }

    // بررسی وجود پیمان
    const contract = await db.payrollContract.findUnique({
      where: { id: contractId },
    })

    if (!contract) {
      return NextResponse.json({ error: 'پیمان یافت نشد' }, { status: 404 })
    }

    const mappings: Record<number, string> = JSON.parse(mappingsStr)
    const startRow = parseInt(startRowStr, 10)
    const sheetIndex = sheetIndexStr ? parseInt(sheetIndexStr, 10) : undefined

    console.log('Import config:', {
      fileName: file.name,
      startRow,
      sheetName,
      sheetIndex,
      importMode,
      overwriteExisting,
      contractId,
      contractName: contract.name,
      mappingsCount: Object.keys(mappings).length,
    })

    // تبدیل mappings به ColumnMapping[]
    const columnMappings: ColumnMapping[] = Object.entries(mappings)
      .filter(([_, dbField]) => dbField && dbField !== '__SKIP__')
      .map(([colIndex, dbField]) => ({
        excelColumnIndex: parseInt(colIndex, 10),
        dbField,
      }))

    if (columnMappings.length === 0) {
      return NextResponse.json(
        { error: 'هیچ ستونی نگاشت نشده است' },
        { status: 400 }
      )
    }

    // خواندن و اعتبارسنجی داده‌ها
    const buffer = Buffer.from(await file.arrayBuffer())
    const result = await importAndValidateExcelData(
      buffer,
      {
        mappings: columnMappings,
        startRow,
        sheetName: sheetName || undefined,
        sheetIndex,
      },
      personnelImportSchema
    )

    console.log('Excel parsed:', {
      validRows: result.data.length,
      errors: result.errors.length,
    })

    if (result.errors.length > 0) {
      console.log('Validation errors:', result.errors.slice(0, 5))
    }

    // پردازش داده‌ها
    const createdPersonnel: any[] = []
    const updatedPersonnel: any[] = []
    const errors: Array<{ row: number; data: any; message: string }> = []

    // اضافه کردن خطاهای اعتبارسنجی
    errors.push(...result.errors.map(err => ({
      row: err.row,
      data: err.data,
      message: err.message
    })))

    for (const data of result.data) {
      try {
        if (importMode === 'UPDATE' || importMode === 'UPSERT') {
          // جستجوی رکورد موجود بر اساس nationalCode
          const existingPersonnel = await db.payrollPersonnel.findFirst({
            where: {
              nationalCode: data.nationalCode,
              deletedAt: null,
            },
          })

          if (existingPersonnel) {
            // آپدیت رکورد موجود
            const updateData: any = {}
            
            // فقط فیلدهایی که در اکسل هستند را بررسی می‌کنیم
            for (const [key, value] of Object.entries(data)) {
              if (value === null || value === undefined) continue
              
              // اگر overwriteExisting فعال باشه، همه فیلدها را آپدیت می‌کنیم
              // وگرنه فقط فیلدهای خالی را پر می‌کنیم
              const existingValue = (existingPersonnel as any)[key]
              if (overwriteExisting || !existingValue) {
                updateData[key] = value
              }
            }

            // همیشه contractId را آپدیت می‌کنیم
            updateData.contractId = contractId

            if (Object.keys(updateData).length > 0) {
              const updated = await db.payrollPersonnel.update({
                where: { id: existingPersonnel.id },
                data: updateData,
              })
              updatedPersonnel.push(updated)
            } else {
              // هیچ فیلدی برای آپدیت نبود
              updatedPersonnel.push(existingPersonnel)
            }
          } else if (importMode === 'UPSERT') {
            // رکورد وجود نداره، ایجاد می‌کنیم
            const personnel = await db.payrollPersonnel.create({
              data: {
                contractId,
                firstName: data.firstName,
                lastName: data.lastName,
                nationalCode: data.nationalCode,
                mobile: data.mobile,
                personnelCode: data.personnelCode,
                joinDate: data.joinDate,
                leaveDate: data.leaveDate || null,
              },
            })
            createdPersonnel.push(personnel)
          } else {
            // حالت UPDATE و رکورد پیدا نشد
            errors.push({
              row: result.data.indexOf(data) + startRow,
              data,
              message: 'رکورد با کد ملی مشخص شده یافت نشد',
            })
          }
        } else {
          // حالت CREATE
          const personnel = await db.payrollPersonnel.create({
            data: {
              contractId,
              firstName: data.firstName,
              lastName: data.lastName,
              nationalCode: data.nationalCode,
              mobile: data.mobile,
              personnelCode: data.personnelCode,
              joinDate: data.joinDate,
              leaveDate: data.leaveDate || null,
            },
          })
          createdPersonnel.push(personnel)
        }
      } catch (error: any) {
        let errorMessage = 'خطا در ذخیره'
        
        // بررسی خطای unique constraint
        if (error.code === 'P2002') {
          const target = error.meta?.target
          if (target?.includes('nationalCode')) {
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
    
    const duration = Date.now() - startTime
    const totalSuccess = createdPersonnel.length + updatedPersonnel.length

    console.log('Final result:', {
      created: createdPersonnel.length,
      updated: updatedPersonnel.length,
      errors: errors.length,
      duration: `${duration}ms`,
    })

    return NextResponse.json({
      successCount: totalSuccess,
      failureCount: errors.length,
      created: createdPersonnel.length,
      updated: updatedPersonnel.length,
      errors: errors.length > 0 ? errors : undefined,
    })
  } catch (error: any) {
    console.error('Bulk import error:', error)
    return NextResponse.json(
      { error: error.message || 'خطای سرور' },
      { status: 500 }
    )
  }
}
