import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { importAndValidateExcelData, normalizePersianText, type ColumnMapping } from '@atlas/excel-import'
import { parseJalaliDateString } from '@/lib/utils/parse-jalali-date'
import { z } from 'zod'
import { EmploymentType, PermanentType, EmploymentStatus, Gender, ImportStatus } from '@prisma/etebar-client'
import { normalizeNationalCode } from '@atlas/kyc/utils'

// فیلدهای عددی/شناسه‌ای — نباید حروفشون نرمال بشه (چون اصلاً حرف ندارن، فقط رقم لاتین
// که باید همون‌طور بمونه تا با regex/unique-constraint‌های موجود سازگار باشه)
const textPreprocess = (val: unknown) => val != null ? normalizePersianText(String(val)) : null
const idPreprocess = (val: unknown) => val != null ? String(val).trim() : null
// ETB-M15-03: کد ملی از اکسل — ارقام فارسی/عربی و padding ۸/۹ رقمی → ۱۰ رقم لاتین
const nationalCodePreprocess = (val: unknown) => val != null ? normalizeNationalCode(String(val).trim()) : null

const MOBILE_REGEX = /^09\d{9}$/

/**
 * اکسل‌های واقعی گاهی به‌جای شماره موبایل، متن یادداشت‌گونه دارن (مثلاً «رسمی»، «بررسی»)
 * — اگر مقدار الگوی موبایل معتبر نباشه، null برمی‌گردونیم؛ وگرنه با unique constraint
 * (organizationId, mobile) این متن‌های تکراری چند پرسنل رو رد می‌کنه («اطلاعات تکراری»)
 */
const mobilePreprocess = (val: unknown): string | null => {
  if (val == null) return null
  let digits = String(val).trim().replace(/\D/g, '')
  if (digits.length === 10 && digits.startsWith('9')) digits = '0' + digits
  return MOBILE_REGEX.test(digits) ? digits : null
}

const personnelImportSchema = z.object({
  personnelCode: z.preprocess(idPreprocess, z.string().optional().nullable()),
  nationalCode: z.preprocess(nationalCodePreprocess, z.string().optional().nullable()),
  serialNumber: z.preprocess(textPreprocess, z.string().optional().nullable()),
  membershipNumber: z.preprocess(idPreprocess, z.string().optional().nullable()),
  idBookletNumber: z.preprocess(idPreprocess, z.string().optional().nullable()),
  firstName: z.preprocess(
    (val) => val != null ? normalizePersianText(String(val)) : '',
    z.string().min(1, 'نام الزامی است')
  ),
  lastName: z.preprocess(
    (val) => val != null ? normalizePersianText(String(val)) : '',
    z.string().min(1, 'نام خانوادگی الزامی است')
  ),
  fatherName: z.preprocess(textPreprocess, z.string().optional().nullable()),
  birthDate: z.preprocess(
    (val) => parseJalaliDateString(val),
    z.date().optional().nullable()
  ),
  mobile: z.preprocess(mobilePreprocess, z.string().optional().nullable()),
  phone: z.preprocess(idPreprocess, z.string().optional().nullable()),
  email: z.preprocess(
    (val) => (val === '' || val === null || val === undefined) ? null : val,
    z.string().email('ایمیل نامعتبر است').nullable().optional()
  ),
  position: z.preprocess(textPreprocess, z.string().optional().nullable()),
  employmentType: z.preprocess(idPreprocess, z.string().optional().nullable()),
  permanentType: z.preprocess(idPreprocess, z.string().optional().nullable()),
  employmentStatus: z.preprocess(idPreprocess, z.string().optional().nullable()),
  workCity: z.preprocess(textPreprocess, z.string().optional().nullable()),
  bankName: z.preprocess(textPreprocess, z.string().optional().nullable()),
  bankAccount: z.preprocess(idPreprocess, z.string().optional().nullable()),
  shebaNumber: z.preprocess(idPreprocess, z.string().optional().nullable()),
  cardNumber: z.preprocess(idPreprocess, z.string().optional().nullable()),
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

    if (!user || !['SUPER_ADMIN', 'ADMIN', 'OPERATOR', 'ORGANIZATION_ADMIN'].includes(user.role)) {
      return NextResponse.json(
        { error: 'شما دسترسی لازم برای این عملیات را ندارید' },
        { status: 403 }
      )
    }

    // organizationId از دیتابیس (برای SUPER_ADMIN از switcher ست شده)
    const organizationId = user.organizationId
    if (!organizationId) {
      return NextResponse.json(
        { error: 'لطفاً ابتدا سازمان فعال را از منوی بالا انتخاب کنید' },
        { status: 400 }
      )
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
    const sheetName = formData.get('sheetName') as string | null
    const sheetIndexStr = formData.get('sheetIndex') as string | null
    const importMode = (formData.get('importMode') as string) || 'CREATE' // CREATE | UPDATE | UPSERT
    const overwriteExisting = formData.get('overwriteExisting') === 'true'
    const defaultEmploymentType = formData.get('defaultEmploymentType') as string | null

    if (!file) {
      return NextResponse.json({ error: 'فایل یافت نشد' }, { status: 400 })
    }

    const mappings: Record<number, string> = JSON.parse(mappingsStr)
    const startRow = parseInt(startRowStr, 10)
    const sheetIndex = sheetIndexStr ? parseInt(sheetIndexStr, 10) : undefined
    const fileSize = file.size

    console.log('Import config:', {
      fileName: file.name,
      startRow,
      sheetName,
      sheetIndex,
      importMode,
      overwriteExisting,
      mappingsCount: Object.keys(mappings).length,
      mappings: Object.entries(mappings).slice(0, 5), // نمایش 5 mapping اول
    })

    // تبدیل mappings به ColumnMapping[]
    const columnMappings: ColumnMapping[] = Object.entries(mappings)
      .filter(([_, dbField]) => dbField && dbField !== '__SKIP__')
      .map(([colIndex, dbField]) => ({
        excelColumnIndex: parseInt(colIndex, 10),
        dbField,
      }))

    console.log('Column mappings:', columnMappings.length, 'fields mapped')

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

    console.log('Import result:', {
      totalData: result.data.length,
      totalErrors: result.errors.length,
      firstError: result.errors[0],
    })

    // وارد کردن یا آپدیت داده‌ها
    const createdPersonnel = []
    const updatedPersonnel = []
    const errors: Array<{ row: number; data: any; message: string }> = []
    
    for (let rowIdx = 0; rowIdx < result.data.length; rowIdx++) {
      const data = result.data[rowIdx]
      const rowNumber = result.rows[rowIdx]
      try {
        if (importMode === 'UPDATE' || importMode === 'UPSERT') {
          // جستجوی رکورد موجود با کد ملی یا کد پرسنلی
          const whereConditions = []
          if (data.nationalCode) {
            whereConditions.push({
              organizationId,
              nationalCode: data.nationalCode,
            })
          }
          if (data.personnelCode) {
            whereConditions.push({
              organizationId,
              personnelCode: data.personnelCode,
            })
          }

          let existingPersonnel = null
          for (const condition of whereConditions) {
            existingPersonnel = await db.personnel.findFirst({ where: condition })
            if (existingPersonnel) break
          }

          // اگر با کد ملی/کد پرسنلی پیدا نشد، بر اساس نام+نام‌خانوادگی (نرمال‌شده) هم چک می‌کنیم —
          // جلوگیری از ایجاد رکورد تکراری وقتی کد ملی در اکسل با آنچه قبلاً ثبت شده مطابقت نداره
          if (!existingPersonnel && data.firstName && data.lastName) {
            existingPersonnel = await db.personnel.findFirst({
              where: {
                organizationId,
                firstName: data.firstName,
                lastName: data.lastName,
                deletedAt: null,
              },
            })
          }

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

            // اگر defaultEmploymentType تنظیم شده و employmentType در data نیست
            if (defaultEmploymentType && !data.employmentType) {
              const existingValue = existingPersonnel.employmentType
              if (overwriteExisting || !existingValue) {
                updateData.employmentType = defaultEmploymentType
              }
            }

            if (Object.keys(updateData).length > 0) {
              const updated = await db.personnel.update({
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
            const personnel = await db.personnel.create({
              data: {
                organization: { connect: { id: organizationId } },
                personnelCode: data.personnelCode,
                nationalCode: data.nationalCode,
                serialNumber: data.serialNumber,
                membershipNumber: data.membershipNumber,
                idBookletNumber: data.idBookletNumber,
                firstName: data.firstName,
                lastName: data.lastName,
                fatherName: data.fatherName,
                birthDate: data.birthDate,
                mobile: data.mobile,
                phone: data.phone,
                email: data.email,
                position: data.position,
                employmentType: (data.employmentType || defaultEmploymentType) as EmploymentType | null,
                permanentType: data.permanentType as PermanentType | null,
                employmentStatus: data.employmentStatus as EmploymentStatus | undefined,
                workCity: data.workCity,
                bankName: data.bankName,
                bankAccount: data.bankAccount,
                shebaNumber: data.shebaNumber,
                cardNumber: data.cardNumber,
                // پرسنل ایجادشده توسط مدیر (bulk) = عضو تأییدشده
                rosterStatus: 'LISTED',
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                ...({ registrationApprovalStatus: 'APPROVED' } as any),
              },
            })
            createdPersonnel.push(personnel)
          } else {
            // حالت UPDATE و رکورد پیدا نشد
            errors.push({
              row: rowNumber,
              data,
              message: 'رکورد با کد ملی، کد پرسنلی یا نام و نام‌خانوادگی مشخص‌شده یافت نشد',
            })
          }
        } else {
          // حالت CREATE
          const personnel = await db.personnel.create({
            data: {
              organization: { connect: { id: organizationId } },
              personnelCode: data.personnelCode,
              nationalCode: data.nationalCode,
              serialNumber: data.serialNumber,
              membershipNumber: data.membershipNumber,
              idBookletNumber: data.idBookletNumber,
              firstName: data.firstName,
              lastName: data.lastName,
              fatherName: data.fatherName,
              birthDate: data.birthDate,
              mobile: data.mobile,
              phone: data.phone,
              email: data.email,
              position: data.position,
              employmentType: (data.employmentType || defaultEmploymentType) as EmploymentType | null,
              permanentType: data.permanentType as PermanentType | null,
              employmentStatus: data.employmentStatus as EmploymentStatus | undefined,
              workCity: data.workCity,
              bankName: data.bankName,
              bankAccount: data.bankAccount,
              shebaNumber: data.shebaNumber,
              cardNumber: data.cardNumber,
              // پرسنل ایجادشده توسط مدیر (bulk) = عضو تأییدشده
              rosterStatus: 'LISTED',
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              ...({ registrationApprovalStatus: 'APPROVED' } as any),
            },
          })
          createdPersonnel.push(personnel)
        }
      } catch (error: any) {
        let errorMessage = 'خطا در ذخیره'
        
        // بررسی خطای unique constraint — meta.target با آداپتور pg معمولاً نام constraint
        // است (مثل "Personnel_organizationId_mobile_key")، نه دقیقاً نام فیلد؛ پس باید
        // substring چک بشه، نه تطبیق دقیق عنصر آرایه
        if (error.code === 'P2002') {
          const target: string[] | undefined = error.meta?.target
          const targetHas = (field: string) => target?.some((t) => t.includes(field)) ?? false

          if (targetHas('personnelCode')) {
            errorMessage = `کد پرسنلی تکراری: ${data.personnelCode}`
          } else if (targetHas('nationalCode')) {
            errorMessage = `کد ملی تکراری: ${data.nationalCode}`
          } else if (targetHas('mobile')) {
            const owner = await db.personnel.findFirst({
              where: { organizationId, mobile: data.mobile },
              select: { firstName: true, lastName: true, nationalCode: true },
            })
            errorMessage = owner
              ? `موبایل ${data.mobile} قبلاً برای «${owner.firstName} ${owner.lastName}» (کد ملی ${owner.nationalCode ?? '—'}) ثبت شده است`
              : `موبایل تکراری: ${data.mobile}`
          } else {
            errorMessage = `اطلاعات تکراری (${target?.join(', ') ?? 'نامشخص'})`
          }
        } else {
          errorMessage = error.message || 'خطای نامشخص'
        }
        
        errors.push({
          row: rowNumber,
          data,
          message: errorMessage,
        })
      }
    }
    
    const processedAt = new Date()
    const duration = Date.now() - startTime
    const totalSuccess = createdPersonnel.length + updatedPersonnel.length

    console.log('Final result:', {
      created: createdPersonnel.length,
      updated: updatedPersonnel.length,
      errors: errors.length,
    })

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
        successCount: totalSuccess,
        failureCount: errors.length,
        summary: {
          duration,
          startRow,
          mappings,
          sheetName,
          sheetIndex,
          importMode,
          overwriteExisting,
          created: createdPersonnel.length,
          updated: updatedPersonnel.length,
        },
        errors: errors.length > 0 ? (errors as any) : null,
      },
    })

    return NextResponse.json({
      successCount: totalSuccess,
      failureCount: errors.length,
      created: createdPersonnel.length,
      updated: updatedPersonnel.length,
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
