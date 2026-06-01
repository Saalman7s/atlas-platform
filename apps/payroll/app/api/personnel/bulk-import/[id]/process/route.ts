import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import * as XLSX from 'xlsx'

// Helper to parse date (supports both Jalali and Gregorian)
function parseDate(value: any): Date | null {
  if (!value) return null
  
  const str = String(value).trim()
  
  // Try Jalali format: 1402/01/01
  if (str.match(/^\d{4}\/\d{1,2}\/\d{1,2}$/)) {
    const [year, month, day] = str.split('/').map(Number)
    // Simple conversion (approximate) - for production use a proper library
    const gregorianYear = year + 621
    return new Date(gregorianYear, month - 1, day)
  }
  
  // Try ISO format or other standard formats
  const date = new Date(str)
  if (!isNaN(date.getTime())) {
    return date
  }
  
  return null
}

// Helper to normalize mobile number
function normalizeMobile(value: any): string {
  if (!value) return ''
  
  let mobile = String(value).trim().replace(/\s+/g, '')
  
  // Remove +98 or 0098 prefix
  mobile = mobile.replace(/^(\+98|0098)/, '0')
  
  // Ensure it starts with 09
  if (!mobile.startsWith('0') && mobile.length === 10) {
    mobile = '0' + mobile
  }
  
  return mobile
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'غیرمجاز' }, { status: 401 })
    }

    const body = await req.json()
    const { sheetName, headerRow, columnMapping, importMode, overwriteExisting } = body

    if (!sheetName) {
      return NextResponse.json({ error: 'شیت انتخاب نشده است' }, { status: 400 })
    }

    if (headerRow === null || headerRow === undefined) {
      return NextResponse.json({ error: 'ردیف عناوین انتخاب نشده است' }, { status: 400 })
    }

    if (!columnMapping) {
      return NextResponse.json({ error: 'تطبیق ستون‌ها ارسال نشده است' }, { status: 400 })
    }

    // Get import record
    const importRecord = await db.personnelImport.findUnique({
      where: { id },
    })

    if (!importRecord) {
      return NextResponse.json({ error: 'رکورد یافت نشد' }, { status: 404 })
    }

    if (importRecord.status !== 'PENDING') {
      return NextResponse.json(
        { error: 'این رکورد قبلاً پردازش شده است' },
        { status: 400 }
      )
    }

    // Get workbook data from summary
    const summary = importRecord.summary as any
    if (!summary || !summary.workbookData) {
      return NextResponse.json(
        { error: 'داده‌های فایل یافت نشد' },
        { status: 400 }
      )
    }

    // Decode workbook from base64
    const workbookBuffer = Buffer.from(summary.workbookData, 'base64')
    const workbook = XLSX.read(workbookBuffer, { type: 'buffer' })

    // Get selected sheet
    const worksheet = workbook.Sheets[sheetName]
    if (!worksheet) {
      return NextResponse.json({ error: 'شیت انتخاب شده یافت نشد' }, { status: 400 })
    }

    // Parse sheet to JSON
    const jsonData = XLSX.utils.sheet_to_json(worksheet, {
      header: 1,
      defval: null,
      raw: false, // Convert all values to strings
    }) as any[][]

    // Extract headers from selected row
    const headerRowData = jsonData[headerRow]
    if (!headerRowData) {
      return NextResponse.json({ error: 'ردیف عناوین خالی است' }, { status: 400 })
    }

    const headers = headerRowData
      .map((h: any) => String(h || '').trim())
      .filter((h: string) => h !== '')

    if (headers.length === 0) {
      return NextResponse.json({ error: 'هیچ عنوانی در ردیف انتخاب شده یافت نشد' }, { status: 400 })
    }

    // Extract all data rows after header
    const allDataRows = jsonData
      .slice(headerRow + 1)
      .filter((row: any[]) =>
        row.some((cell: any) => cell !== null && cell !== undefined && String(cell).trim() !== '')
      )
      .map((row: any[]) => {
        const obj: Record<string, any> = {}
        headers.forEach((header: string, index: number) => {
          obj[header] = row[index]
        })
        return obj
      })

    if (allDataRows.length === 0) {
      return NextResponse.json({ error: 'هیچ داده‌ای برای پردازش یافت نشد' }, { status: 400 })
    }

    // Update status to PROCESSING
    await db.personnelImport.update({
      where: { id },
      data: {
        status: 'PROCESSING',
        columnMapping,
        importMode,
        overwriteExisting,
      },
    })

    const results = []
    let created = 0
    let updated = 0
    let skipped = 0
    let errors = 0

    // Field name mapping for Persian error messages
    const fieldLabels: Record<string, string> = {
      firstName: 'نام',
      lastName: 'نام خانوادگی',
      nationalCode: 'کد ملی',
      personnelCode: 'کد پرسنلی',
    }

    // Process each row
    for (let i = 0; i < allDataRows.length; i++) {
      const rowData = allDataRows[i]
      const rowNumber = i + headerRow + 2 // Excel row number (1-indexed + header row)

      try {
        // Map to personnel fields
        const personnelData: any = {}
        Object.entries(columnMapping).forEach(([field, excelColumn]) => {
          if (excelColumn && excelColumn !== '__NONE__') {
            // Extract actual column name (remove __index suffix if present)
            const columnStr = excelColumn as string
            const actualColumn = columnStr.includes('__') ? columnStr.split('__')[0] : columnStr
            personnelData[field] = (rowData as Record<string, any>)[actualColumn]
          }
        })

        // Validate required fields
        const requiredFields = ['firstName', 'lastName', 'nationalCode', 'personnelCode']
        const missingFields = requiredFields.filter((f) => !personnelData[f])

        if (missingFields.length > 0) {
          results.push({
            rowNumber,
            status: 'error',
            data: personnelData,
            message: `فیلدهای الزامی خالی است: ${missingFields.map((f) => fieldLabels[f] || f).join('، ')}`,
          })
          errors++
          continue
        }

        // Normalize data
        const firstName = String(personnelData.firstName).trim()
        const lastName = String(personnelData.lastName).trim()
        const nationalCode = String(personnelData.nationalCode).trim()
        const mobile = personnelData.mobile ? normalizeMobile(personnelData.mobile) : null
        const personnelCode = String(personnelData.personnelCode).trim()
        const joinDate = personnelData.joinDate ? parseDate(personnelData.joinDate) : null

        // Validate nationalCode is numeric
        if (!/^\d+$/.test(nationalCode)) {
          results.push({
            rowNumber,
            status: 'error',
            data: personnelData,
            message: 'کد ملی باید فقط شامل اعداد باشد',
          })
          errors++
          continue
        }

        // Validate personnelCode is numeric
        if (!/^\d+$/.test(personnelCode)) {
          results.push({
            rowNumber,
            status: 'error',
            data: personnelData,
            message: 'کد پرسنلی باید فقط شامل اعداد باشد',
          })
          errors++
          continue
        }

        // Validate joinDate if provided
        if (personnelData.joinDate && !joinDate) {
          results.push({
            rowNumber,
            status: 'error',
            data: personnelData,
            message: 'فرمت تاریخ استخدام نامعتبر است',
          })
          errors++
          continue
        }

        // Check if personnel exists
        const existingPersonnel = await db.payrollPersonnel.findFirst({
          where: {
            contractId: importRecord.contractId,
            OR: [{ nationalCode }, { personnelCode }],
          },
        })

        if (existingPersonnel) {
          if (importMode === 'CREATE') {
            results.push({
              rowNumber,
              status: 'skipped',
              data: personnelData,
              message: 'پرسنل از قبل وجود دارد (حالت CREATE)',
            })
            skipped++
            continue
          }

          // UPDATE or UPSERT mode
          const updateData: any = {
            firstName,
            lastName,
            nationalCode,
            personnelCode,
          }

          if (mobile) updateData.mobile = mobile
          if (joinDate) updateData.joinDate = joinDate

          if (overwriteExisting) {
            // Overwrite all fields
            await db.payrollPersonnel.update({
              where: { id: existingPersonnel.id },
              data: updateData,
            })
          } else {
            // Only update empty fields
            const fieldsToUpdate: any = {}
            if (!existingPersonnel.firstName) fieldsToUpdate.firstName = firstName
            if (!existingPersonnel.lastName) fieldsToUpdate.lastName = lastName
            if (!existingPersonnel.mobile && mobile) fieldsToUpdate.mobile = mobile
            if (!existingPersonnel.joinDate && joinDate) fieldsToUpdate.joinDate = joinDate

            if (Object.keys(fieldsToUpdate).length > 0) {
              await db.payrollPersonnel.update({
                where: { id: existingPersonnel.id },
                data: fieldsToUpdate,
              })
            }
          }

          results.push({
            rowNumber,
            status: 'updated',
            data: personnelData,
            personnelId: existingPersonnel.id,
            message: 'به‌روز شد',
          })
          updated++
        } else {
          if (importMode === 'UPDATE') {
            results.push({
              rowNumber,
              status: 'skipped',
              data: personnelData,
              message: 'پرسنل یافت نشد (حالت UPDATE)',
            })
            skipped++
            continue
          }

          // CREATE or UPSERT mode
          const newPersonnel = await db.payrollPersonnel.create({
            data: {
              firstName,
              lastName,
              nationalCode,
              mobile,
              personnelCode,
              joinDate,
              contractId: importRecord.contractId,
              isActive: true,
            },
          })

          results.push({
            rowNumber,
            status: 'created',
            data: personnelData,
            personnelId: newPersonnel.id,
            message: 'ایجاد شد',
          })
          created++
        }
      } catch (error: any) {
        console.error(`Error processing row ${rowNumber}:`, error)
        results.push({
          rowNumber,
          status: 'error',
          data: {},
          message: error.message || 'خطای نامشخص',
        })
        errors++
      }
    }

    // Update import record with results
    await db.personnelImport.update({
      where: { id },
      data: {
        status: 'COMPLETED',
        processedAt: new Date(),
        summary: {
          totalRows: allDataRows.length,
          created,
          updated,
          skipped,
          errors,
        },
        report: results,
      },
    })

    return NextResponse.json({
      success: true,
      summary: {
        total: allDataRows.length,
        created,
        updated,
        skipped,
        errors,
      },
    })
  } catch (error: any) {
    console.error('Process import error:', error)

    // Update status to FAILED
    try {
      await db.personnelImport.update({
        where: { id },
        data: {
          status: 'FAILED',
          errorMessage: error.message,
        },
      })
    } catch (updateError) {
      console.error('Failed to update import status:', updateError)
    }

    return NextResponse.json({ error: 'خطا در پردازش' }, { status: 500 })
  }
}
