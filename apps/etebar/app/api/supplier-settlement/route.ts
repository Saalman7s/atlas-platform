import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireOrganizationId, requireSession } from '@/lib/api-helpers'
import { getCurrentMonthPayment } from '@/lib/utils/purchase-calc'
import * as XLSX from 'xlsx'

/**
 * API تسویه فروشگاه‌ها - تجمیع اقساط به ازای هر supplier
 * برای ارسال به تعاونی جهت تسویه با فروشگاه‌ها
 */
function aggregateBySupplier(items: any[]) {
  const map = new Map<string, {
    supplierId: string
    supplierName: string
    supplierCode: string
    totalAmount: number
    itemCount: number
  }>()

  for (const item of items) {
    const key = item.supplierId
    if (!map.has(key)) {
      map.set(key, {
        supplierId: item.supplierId,
        supplierName: item.supplier.name,
        supplierCode: item.supplier.code,
        totalAmount: 0,
        itemCount: 0,
      })
    }
    const row = map.get(key)!
    row.itemCount += 1
    
    // محاسبه مبلغ این ماه
    const payment = getCurrentMonthPayment(
      Number(item.installmentValue),
      Number(item.monthAmount),
      item.currentMonth
    )
    row.totalAmount += payment
  }

  return Array.from(map.values())
}

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = getOrgFilter(user)

  const period = req.nextUrl.searchParams.get('period')
  const download = req.nextUrl.searchParams.get('download') === 'true'

  // همه اقساط فعال
  const items = await db.installment.findMany({
    where: {
      ...(organizationId ? { organizationId } : {}),
      status: { notIn: ['CANCELLED'] },
      remainingAmount: { gt: 0 }
    },
    include: {
      supplier: { select: { id: true, name: true, code: true } },
    },
    orderBy: { supplier: { code: 'asc' } },
  })

  const aggregated = aggregateBySupplier(items)

  if (download) {
    // ساخت Excel
    const rows = aggregated.map((row, idx) => ({
      'ردیف': idx + 1,
      'نام فروشگاه': row.supplierName,
      'کد فروشگاه': row.supplierCode,
      'تعداد اقساط': row.itemCount,
      'مبلغ کل': row.totalAmount,
    }))

    const worksheet = XLSX.utils.json_to_sheet(rows)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, 'تسویه فروشگاه‌ها')

    // تنظیم عرض ستون‌ها
    worksheet['!cols'] = [
      { wch: 8 },  // ردیف
      { wch: 30 }, // نام فروشگاه
      { wch: 15 }, // کد فروشگاه
      { wch: 15 }, // تعداد اقساط
      { wch: 20 }, // مبلغ کل
    ]

    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' })
    const filename = `supplier-settlement-${period || 'all'}.xlsx`

    return new NextResponse(buffer, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    })
  }

  return NextResponse.json({ success: true, data: aggregated })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = await requireOrganizationId(user)

  const body = await req.json()
  const { period } = body

  if (!period) {
    return jsonError('period الزامی است', 400)
  }

  // محاسبه aggregate برای هر supplier
  const items = await db.installment.findMany({
    where: {
      ...(organizationId ? { organizationId } : {}),
      status: { notIn: ['CANCELLED'] },
      remainingAmount: { gt: 0 }
    },
    include: {
      supplier: { select: { id: true, name: true, code: true } },
    },
  })

  const aggregated = aggregateBySupplier(items)

  // ثبت در SupplierSettlement
  const records = await Promise.all(
    aggregated.map((row) =>
      db.supplierSettlement.upsert({
        where: {
          organizationId_supplierId_period: {
            organizationId: organizationId!,
            supplierId: row.supplierId!,
            period,
          },
        },
        create: {
          organizationId: organizationId!,
          supplierId: row.supplierId!,
          period,
          totalAmount: row.totalAmount || 0,
          itemCount: row.itemCount,
        },
        update: {
          totalAmount: row.totalAmount,
          itemCount: row.itemCount,
        },
      })
    )
  )

  return NextResponse.json({
    success: true,
    message: `${records.length} رکورد تسویه ثبت شد`,
    data: records,
  })
}
