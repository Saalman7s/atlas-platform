import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import * as XLSX from 'xlsx'
import { readFile } from 'fs/promises'
import path from 'path'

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
    const { columnMapping, importMode, overwriteExisting } = body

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

    // Get data from report field (stored during upload)
    const allDataRows = importRecord.report as any[]
    
    if (!allDataRows || !Array.isArray(allDataRows) || allDataRows.length === 0) {
      return NextResponse.json(
        { error: 'داده‌های فایل یافت نشد' },
        { status: 400 }
      )
    }

    const summary = importRecord.summary as any
    if (!summary || !summary.headers) {
      return NextResponse.json(
        { error: 'هدرهای فایل یافت نشد' },
        { status: 400 }
      )
    }

    const headers = summary.headers as string[]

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
      const rowNumber = i + (importRecord.headerRow || 1) + 1 // Excel row number

      try {
        // Map to personnel fields
        const personnelData: any = {}
        Object.entries(columnMapping).forEach(([field, excelColumn]) => {
          if (excelColumn && excelColumn !== '__NONE__') {
            // Extract actual column name (remove __index suffix if present)
            const columnStr = excelColumn as string
            const actualColumn = columnStr.includes('__') 
              ? columnStr.split('__')[0]
              : columnStr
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
            message: `فیلدهای الزامی خالی است: ${missingFields.map(f => fieldLabels[f] || f).join('، ')}`,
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
            message: 'تاریخ استخدام نامعتبر است',
          })
          errors++
          continue
        }

        // Validate mobile format if provided
        if (mobile && !mobile.match(/^09\d{9}$/)) {
          results.push({
            rowNumber,
            status: 'error',
            data: personnelData,
            message: 'شماره موبایل نامعتبر است (باید 11 رقم و با 09 شروع شود)',
          })
          errors++
          continue
        }

        // Check if personnel exists
        const whereConditions: any[] = [{ nationalCode }]
        
        // Only add mobile to OR if it's not null
        if (mobile) {
          whereConditions.push({ mobile })
        }
        
        const existing = await db.payrollPersonnel.findFirst({
          where: {
            OR: whereConditions,
          },
        })

        if (existing) {
          if (importMode === 'CREATE') {
            results.push({
              rowNumber,
              status: 'skipped',
              data: personnelData,
              message: 'پرسنل با این کد ملی یا موبایل قبلاً ثبت شده است',
            })
            skipped++
            continue
          }

          // UPDATE or UPSERT mode
          const updateData: any = {}

          if (overwriteExisting) {
            // Overwrite all fields
            updateData.firstName = firstName
            updateData.lastName = lastName
            updateData.personnelCode = personnelCode
            updateData.joinDate = joinDate
            updateData.contractId = importRecord.contractId
          } else {
            // Only update empty fields
            if (!existing.firstName) updateData.firstName = firstName
            if (!existing.lastName) updateData.lastName = lastName
            if (!existing.personnelCode) updateData.personnelCode = personnelCode
            if (!existing.joinDate) updateData.joinDate = joinDate
          }

          if (Object.keys(updateData).length > 0) {
            await db.payrollPersonnel.update({
              where: { id: existing.id },
              data: updateData,
            })

            results.push({
              rowNumber,
              status: 'updated',
              data: personnelData,
              personnelId: existing.id,
              message: 'به‌روزرسانی شد',
            })
            updated++
          } else {
            results.push({
              rowNumber,
              status: 'skipped',
              data: personnelData,
              personnelId: existing.id,
              message: 'بدون تغییر',
            })
            skipped++
          }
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
