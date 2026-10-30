import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession } from '@/lib/api-helpers'
import { isCreditLocked, creditModuleDisabledResponse } from '@/lib/credit-module'
import * as XLSX from 'xlsx'

const FULL_ACCESS_ROLES = ['SUPER_ADMIN', 'ADMIN']

interface ExcelRow {
  firstName: string
  lastName: string
  personnelCode: string
  nationalCode: string
  monthlyLimit: number
}

function parseExcel(buffer: Buffer): ExcelRow[] {
  const workbook = XLSX.read(buffer, { type: 'buffer' })
  const sheet = workbook.Sheets[workbook.SheetNames[0]]
  const data = XLSX.utils.sheet_to_json<any>(sheet)
  
  return data.map((row, index) => {
    const rowNum = index + 2 // Excel row number (header is row 1)
    
    if (!row['نام'] || !row['کد پرسنلی'] || !row['کد ملی'] || !row['اعتبار ماهیانه']) {
      throw new Error(`ردیف ${rowNum}: ستون‌های الزامی خالی است`)
    }
    
    const monthlyLimit = parseInt(String(row['اعتبار ماهیانه']).replace(/,/g, ''))
    if (isNaN(monthlyLimit) || monthlyLimit < 0) {
      throw new Error(`ردیف ${rowNum}: مبلغ اعتبار نامعتبر است`)
    }
    
    return {
      firstName: String(row['نام']).trim(),
      lastName: String(row['نام خانوادگی']).trim(),
      personnelCode: String(row['کد پرسنلی']).trim(),
      nationalCode: String(row['کد ملی']).trim(),
      monthlyLimit,
    }
  })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (user && (await isCreditLocked(user))) return creditModuleDisabledResponse()
  if (!user || !FULL_ACCESS_ROLES.includes(user.role)) {
    return jsonError('دسترسی غیرمجاز', 403)
  }
  
  const organizationId = getOrgFilter(user)
  if (!organizationId) {
    return jsonError('سازمان یافت نشد', 400)
  }
  
  try {
    const formData = await req.formData()
    const file = formData.get('file') as File
    
    if (!file) {
      return jsonError('فایل ارسال نشده است', 400)
    }
    
    // Validate file type
    if (!file.name.match(/\.(xlsx|xls)$/i)) {
      return jsonError('فرمت فایل باید Excel باشد (.xlsx یا .xls)', 400)
    }
    
    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024
    if (file.size > maxSize) {
      return jsonError('حجم فایل نباید بیشتر از ۱۰ مگابایت باشد', 400)
    }
    
    // Read file buffer
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    
    // Parse Excel
    let rows: ExcelRow[]
    try {
      rows = parseExcel(buffer)
    } catch (error: any) {
      return jsonError(`خطا در پارس فایل: ${error.message}`, 400)
    }
    
    if (rows.length === 0) {
      return jsonError('فایل خالی است', 400)
    }
    
    // Create import record
    const importRecord = await db.creditImport.create({
      data: {
        organizationId,
        fileName: file.name,
        fileSize: file.size,
        status: 'PENDING',
        uploadedById: user.id,
        summary: { totalRows: rows.length },
        report: rows as any, // Store rows for processing
      },
    })
    
    // TODO: Trigger async processing job
    // For now, process synchronously
    await processImport(importRecord.id)
    
    return NextResponse.json({
      success: true,
      importId: importRecord.id,
      message: 'فایل با موفقیت آپلود شد و در حال پردازش است',
    })
    
  } catch (error: any) {
    console.error('Bulk import error:', error)
    return jsonError('خطا در آپلود فایل', 500)
  }
}

async function processImport(importId: string) {
  try {
    const importRecord = await db.creditImport.findUnique({
      where: { id: importId },
    })
    
    if (!importRecord) {
      throw new Error('Import record not found')
    }
    
    await db.creditImport.update({
      where: { id: importId },
      data: { status: 'PROCESSING' },
    })
    
    const rows = (importRecord.report as any) as ExcelRow[]
    const results = []
    
    for (const row of rows) {
      const personnel = await db.personnel.findFirst({
        where: {
          personnelCode: row.personnelCode,
          nationalCode: row.nationalCode,
          organizationId: importRecord.organizationId,
        },
      })
      
      if (!personnel) {
        results.push({ 
          ...row, 
          status: 'not_found',
          message: 'پرسنل در سامانه یافت نشد',
        })
        continue
      }
      
      if (personnel.employmentType === 'THIRD_PARTY') {
        results.push({ 
          ...row, 
          status: 'third_party_skipped',
          message: 'پرسنل ارکان ثالث - اعتبار ماهیانه ندارد',
        })
        continue
      }
      
      const oldLimit = personnel.monthlyLimit.toNumber()
      const newLimit = row.monthlyLimit
      const diff = newLimit - oldLimit
      
      if (diff !== 0) {
        await db.personnel.update({
          where: { id: personnel.id },
          data: { monthlyLimit: newLimit },
        })
        
        await db.activityLog.create({
          data: {
            userId: importRecord.uploadedById,
            userEmail: '',
            action: 'UPDATE',
            entity: 'Personnel',
            entityId: personnel.id,
            description: `به‌روزرسانی اعتبار از ${oldLimit.toLocaleString('fa-IR')} به ${newLimit.toLocaleString('fa-IR')} ریال (تفاوت: ${diff.toLocaleString('fa-IR')})`,
          },
        })
        
        results.push({ 
          ...row, 
          status: 'updated', 
          oldLimit, 
          newLimit, 
          diff,
          personnelId: personnel.id,
          personnelName: `${personnel.firstName} ${personnel.lastName}`,
        })
      } else {
        results.push({ 
          ...row, 
          status: 'unchanged',
          currentLimit: oldLimit,
          personnelId: personnel.id,
          personnelName: `${personnel.firstName} ${personnel.lastName}`,
        })
      }
    }
    
    const summary = {
      total: results.length,
      updated: results.filter(r => r.status === 'updated').length,
      unchanged: results.filter(r => r.status === 'unchanged').length,
      notFound: results.filter(r => r.status === 'not_found').length,
      thirdPartySkipped: results.filter(r => r.status === 'third_party_skipped').length,
    }
    
    await db.creditImport.update({
      where: { id: importId },
      data: {
        status: 'COMPLETED',
        processedAt: new Date(),
        summary,
        report: results,
      },
    })
    
    // Create notification
    await db.notification.create({
      data: {
        userId: importRecord.uploadedById,
        type: 'SYSTEM',
        priority: 'NORMAL',
        title: 'ورود تجمیعی اعتبارات تکمیل شد',
        message: `${summary.updated} پرسنل به‌روز شد، ${summary.notFound} یافت نشد`,
        link: `/dashboard/credits/bulk-import/${importId}`,
      },
    })
    
  } catch (error: any) {
    console.error('Process import error:', error)
    await db.creditImport.update({
      where: { id: importId },
      data: {
        status: 'FAILED',
        errorMessage: error.message,
      },
    })
  }
}

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (user && (await isCreditLocked(user))) return creditModuleDisabledResponse()
  if (!user || !FULL_ACCESS_ROLES.includes(user.role)) {
    return jsonError('دسترسی غیرمجاز', 403)
  }
  
  const organizationId = getOrgFilter(user)
  
  const imports = await db.creditImport.findMany({
    where: organizationId ? { organizationId } : {},
    include: {
      uploadedBy: {
        select: { id: true, name: true, email: true },
      },
    },
    orderBy: { uploadedAt: 'desc' },
    take: 50,
  })
  
  return NextResponse.json({
    success: true,
    data: imports,
  })
}
