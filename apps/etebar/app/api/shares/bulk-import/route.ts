import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession } from '@/lib/api-helpers'
import { setShareQuantity } from '@/lib/utils/shares'
import { importAndValidateExcelData, type ColumnMapping } from '@atlas/excel-import'

const FULL_ACCESS_ROLES = ['SUPER_ADMIN', 'ADMIN', 'OPERATOR', 'ORGANIZATION_ADMIN']

const shareImportSchema = z.object({
  personnelCode: z.preprocess(
    (val) => (val != null ? String(val).trim() : null),
    z.string().optional().nullable(),
  ),
  nationalCode: z.preprocess(
    (val) => (val != null ? String(val).trim() : null),
    z.string().optional().nullable(),
  ),
  quantity: z.preprocess((val) => {
    if (val == null || val === '') return undefined
    const n = Number(String(val).replace(/,/g, ''))
    return Number.isNaN(n) ? val : n
  }, z.number().int('تعداد سهام باید عدد صحیح باشد').min(0, 'تعداد سهام نمی‌تواند منفی باشد')),
})

/**
 * POST /api/shares/bulk-import
 * ورود دسته‌ای تعداد سهام از اکسل — تطبیق پرسنل موجود با کد ملی یا کد پرسنلی،
 * سپس همان منطق ویرایش دستی مدیر (setShareQuantity) روی هر ردیف اجرا می‌شود.
 * رکورد پرسنلی جدید از این مسیر ساخته نمی‌شود — فقط پرسنل موجود.
 */
export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!FULL_ACCESS_ROLES.includes(user.role)) return jsonError('دسترسی غیرمجاز', 403)

  const organizationId = getOrgFilter(user)

  const formData = await req.formData()
  const file = formData.get('file') as File | null
  const mappingsStr = formData.get('mappings') as string | null
  const startRowStr = formData.get('startRow') as string | null
  const sheetName = formData.get('sheetName') as string | null
  const sheetIndexStr = formData.get('sheetIndex') as string | null

  if (!file) return jsonError('فایل یافت نشد', 400)
  if (!mappingsStr || !startRowStr) return jsonError('پارامترهای ورود ناقص است', 400)

  const mappings: Record<number, string> = JSON.parse(mappingsStr)
  const startRow = parseInt(startRowStr, 10)
  const sheetIndex = sheetIndexStr ? parseInt(sheetIndexStr, 10) : undefined

  const columnMappings: ColumnMapping[] = Object.entries(mappings)
    .filter(([, dbField]) => dbField && dbField !== '__SKIP__')
    .map(([colIndex, dbField]) => ({ excelColumnIndex: parseInt(colIndex, 10), dbField }))

  if (columnMappings.length === 0) return jsonError('هیچ ستونی نگاشت نشده است', 400)
  if (!columnMappings.some((m) => m.dbField === 'quantity')) {
    return jsonError('ستون «تعداد سهام» باید نگاشت شود', 400)
  }
  if (!columnMappings.some((m) => m.dbField === 'nationalCode' || m.dbField === 'personnelCode')) {
    return jsonError('حداقل یکی از ستون‌های «کد ملی» یا «کد پرسنلی» باید نگاشت شود', 400)
  }

  const buffer = Buffer.from(await file.arrayBuffer())
  const result = await importAndValidateExcelData(
    buffer,
    { mappings: columnMappings, startRow, sheetName: sheetName || undefined, sheetIndex },
    shareImportSchema,
  )

  const updated: Array<{ personnelId: string; personnelName: string; previousQuantity: number; quantity: number }> = []
  const unchanged: Array<{ personnelId: string; personnelName: string; quantity: number }> = []
  const errors: Array<{ row: number; message: string; data?: any }> = [...result.errors]

  for (let i = 0; i < result.data.length; i++) {
    const row = result.data[i]
    const rowNumber = startRow + i

    if (!row.nationalCode && !row.personnelCode) {
      errors.push({ row: rowNumber, message: 'کد ملی یا کد پرسنلی الزامی است', data: row })
      continue
    }

    const personnel = await db.personnel.findFirst({
      where: {
        deletedAt: null,
        ...(organizationId ? { organizationId } : {}),
        OR: [
          ...(row.nationalCode ? [{ nationalCode: row.nationalCode }] : []),
          ...(row.personnelCode ? [{ personnelCode: row.personnelCode }] : []),
        ],
      },
    })

    if (!personnel) {
      errors.push({ row: rowNumber, message: 'پرسنل با این کد ملی/پرسنلی یافت نشد', data: row })
      continue
    }

    const { previousQuantity, diff } = await db.$transaction((tx) =>
      setShareQuantity(tx, {
        organizationId: personnel.organizationId,
        personnelId: personnel.id,
        quantity: row.quantity,
        adminUserId: user.id,
      }),
    )

    const personnelName = `${personnel.firstName} ${personnel.lastName}`
    if (diff !== 0) {
      updated.push({ personnelId: personnel.id, personnelName, previousQuantity, quantity: row.quantity })
    } else {
      unchanged.push({ personnelId: personnel.id, personnelName, quantity: row.quantity })
    }
  }

  return NextResponse.json({
    success: true,
    successCount: updated.length + unchanged.length,
    failureCount: errors.length,
    updated: updated.length,
    unchanged: unchanged.length,
    details: { updated, unchanged, errors },
  })
}
