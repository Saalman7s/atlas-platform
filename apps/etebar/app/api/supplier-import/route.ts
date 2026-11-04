import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireOrganizationId, requireSession } from '@/lib/api-helpers'
import { ensureInstallmentSchemaCompat } from '@/lib/db-installment-compat'
import { calcInstallmentBreakdown } from '@/lib/utils/installment-calc'
import { parseJalaliDateString } from '@/lib/utils/parse-jalali-date'
import { importAndValidateExcelData, type ColumnMapping } from '@atlas/excel-import'
import { FULL_ACCESS_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

const numberPreprocess = (val: unknown) => {
  if (val == null || val === '') return undefined
  const n = Number(String(val).replace(/,/g, ''))
  return Number.isNaN(n) ? val : n
}

const rowSchema = z.object({
  personnelCode: z.preprocess((val) => (val != null ? String(val).trim() : ''), z.string().min(1, 'کد پرسنلی الزامی است')),
  invoiceNumber: z.preprocess((val) => (val != null ? String(val).trim() : ''), z.string().min(1, 'شماره فاکتور الزامی است')),
  invoiceDate: z.preprocess(
    (val) => parseJalaliDateString(val),
    z.date({ error: 'تاریخ فاکتور نامعتبر است' }),
  ),
  totalAmount: z.preprocess(numberPreprocess, z.number().min(0, 'مبلغ کل فاکتور نمی‌تواند منفی باشد')),
  downPayment: z.preprocess((val) => numberPreprocess(val) ?? 0, z.number().min(0).default(0)),
  remainingAmount: z.preprocess(numberPreprocess, z.number().min(0, 'مانده حساب نمی‌تواند منفی باشد')),
  installmentCount: z.preprocess(numberPreprocess, z.number().int('تعداد اقساط باید عدد صحیح باشد').min(1, 'تعداد اقساط باید حداقل ۱ باشد')),
  description: z.preprocess((val) => (val != null ? String(val).trim() || null : null), z.string().nullable().optional()),
})

/**
 * POST /api/supplier-import
 * ورود دسته‌ای فاکتورهای خرید یک تأمین‌کننده از اکسل — الگوی نگاشت ستون مثل
 * personnel/bulk-import و shares/bulk-import (آپلود فایل + نگاشت ستون‌ها، نه JSON آماده).
 * برای هر ردیف، پرسنل با کد پرسنلی تطبیق داده می‌شود و یک Installment ساخته می‌شود.
 */
export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!FULL_ACCESS_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('سازمان مشخص نشده', 400)

  const formData = await req.formData()
  const file = formData.get('file') as File | null
  const mappingsStr = formData.get('mappings') as string | null
  const startRowStr = formData.get('startRow') as string | null
  const sheetName = formData.get('sheetName') as string | null
  const sheetIndexStr = formData.get('sheetIndex') as string | null
  const supplierId = formData.get('supplierId') as string | null
  const period = formData.get('period') as string | null

  if (!file) return jsonError('فایل یافت نشد', 400)
  if (!mappingsStr || !startRowStr) return jsonError('پارامترهای ورود ناقص است', 400)
  if (!supplierId) return jsonError('تأمین‌کننده مشخص نشده', 400)
  if (!period) return jsonError('دوره مشخص نشده', 400)

  const supplier = await db.supplier.findFirst({ where: { id: supplierId, organizationId } })
  if (!supplier) return jsonError('تأمین‌کننده یافت نشد', 404)

  const mappings: Record<number, string> = JSON.parse(mappingsStr)
  const startRow = parseInt(startRowStr, 10)
  const sheetIndex = sheetIndexStr ? parseInt(sheetIndexStr, 10) : undefined

  const columnMappings: ColumnMapping[] = Object.entries(mappings)
    .filter(([, dbField]) => dbField && dbField !== '__SKIP__')
    .map(([colIndex, dbField]) => ({ excelColumnIndex: parseInt(colIndex, 10), dbField }))

  if (columnMappings.length === 0) return jsonError('هیچ ستونی نگاشت نشده است', 400)

  const buffer = Buffer.from(await file.arrayBuffer())
  const result = await importAndValidateExcelData(
    buffer,
    { mappings: columnMappings, startRow, sheetName: sheetName || undefined, sheetIndex },
    rowSchema,
  )

  const personnelCodes = [...new Set(result.data.map((r) => r.personnelCode))]
  const personnelList = await db.personnel.findMany({
    where: { organizationId, personnelCode: { in: personnelCodes } },
    select: { id: true, personnelCode: true },
  })
  const personnelMap = new Map(personnelList.map((p) => [p.personnelCode, p.id]))

  let successCount = 0
  let failureCount = 0
  const errors: Array<{ row: number; message: string; data?: any }> = [...result.errors]

  await ensureInstallmentSchemaCompat()

  await db.$transaction(async (tx) => {
    for (let i = 0; i < result.data.length; i++) {
      const row = result.data[i]
      const rowNumber = result.rows[i]
      const personnelId = personnelMap.get(row.personnelCode)

      if (!personnelId) {
        failureCount++
        errors.push({ row: rowNumber, message: `کد پرسنلی ${row.personnelCode} یافت نشد`, data: row })
        continue
      }

      try {
        const { installmentValue, monthAmount } = calcInstallmentBreakdown(row.remainingAmount, row.installmentCount)

        await tx.installment.create({
          data: {
            organizationId,
            personnelId,
            supplierId,
            invoiceNumber: row.invoiceNumber,
            invoiceDate: row.invoiceDate,
            totalAmount: row.totalAmount,
            downPayment: row.downPayment,
            remainingAmount: row.remainingAmount,
            installmentCount: row.installmentCount,
            installmentValue,
            monthAmount,
            description: row.description || null,
            createdById: user.id,
          },
        })
        successCount++
      } catch {
        failureCount++
        errors.push({ row: rowNumber, message: `فاکتور ${row.invoiceNumber} خطا داشت`, data: row })
      }
    }

    await tx.supplierImport.create({
      data: {
        organizationId,
        supplierId,
        period,
        sourceFileName: file.name,
        rowCount: result.data.length,
        successCount,
        failureCount,
        notes: errors.length ? errors.slice(0, 10).map((e) => e.message).join(' | ') : null,
      },
    })
  })

  return NextResponse.json(
    { success: true, data: { rowCount: result.data.length, successCount, failureCount, errors } },
    { status: 201 },
  )
}
