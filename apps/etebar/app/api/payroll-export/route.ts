import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireOrganizationId, requireSession } from '@/lib/api-helpers'

function buildCsv(rows: Record<string, string | number>[]): string {
  if (rows.length === 0) return ''
  const headers = Object.keys(rows[0])
  const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`
  const lines = [headers.map(escape).join(','), ...rows.map((r) => headers.map((h) => escape(r[h])).join(','))]
  return '\uFEFF' + lines.join('\r\n')
}

/**
 * تجمیع installmentها به ازای هر پرسنل:
 *   مبلغ این ماه  = Σ monthAmount      (یک‌قسطه‌ها + باقی‌مانده رُندسازی)
 *   مبلغ جاری    = Σ installmentValue  (اقساط چندماهه)
 *   مانده قابل کسر = Σ remainingAmount
 *   تعداد اقساط  = تعداد سطرهای فعال (هر installment یک قرارداد جداست)
 */
function aggregateByPersonnel(items: any[]) {
  const map = new Map<string, {
    personnelCode: string
    nationalCode: string
    fullName: string
    pxdCode: string
    installmentCount: number
    monthAmount: number
    installmentValue: number
    remainingAmount: number
    notes: string[]
  }>()

  for (const item of items) {
    const key = item.personnel.personnelCode
    if (!map.has(key)) {
      map.set(key, {
        personnelCode: item.personnel.personnelCode,
        nationalCode: item.personnel.nationalCode ?? '',
        fullName: `${item.personnel.firstName} ${item.personnel.lastName}`,
        pxdCode: item.pxdCode,
        installmentCount: 0,
        monthAmount: 0,
        installmentValue: 0,
        remainingAmount: 0,
        notes: [],
      })
    }
    const row = map.get(key)!
    row.installmentCount += 1
    row.monthAmount += Number(item.monthAmount)
    row.installmentValue += Number(item.installmentValue)
    row.remainingAmount += Number(item.remainingAmount)
    if (item.description) row.notes.push(item.description)
    // اگر PXD متفاوت باشه، هر دو رو نشون بده
    if (item.pxdCode !== row.pxdCode) row.pxdCode = `${row.pxdCode}/${item.pxdCode}`
  }

  return Array.from(map.values())
}

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = getOrgFilter(user)

  const period = req.nextUrl.searchParams.get('period')
  const download = req.nextUrl.searchParams.get('download') === 'true'
  const raw = req.nextUrl.searchParams.get('raw') === 'true' // هر installment جداگانه

  let dateFilter = {}
  if (period) {
    const start = new Date(`${period}-01`)
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 1)
    dateFilter = { invoiceDate: { gte: start, lt: end } }
  }

  const items = await db.installment.findMany({
    where: {
      ...(organizationId ? { organizationId } : {}),
      ...dateFilter,
      status: { notIn: ['CANCELLED'] },
    },
    include: {
      personnel: { select: { id: true, firstName: true, lastName: true, personnelCode: true, nationalCode: true } },
      supplier: { select: { id: true, name: true, code: true } },
    },
    orderBy: { personnel: { personnelCode: 'asc' } },
  })

  if (raw) {
    // حالت raw: هر installment یک سطر (برای دیباگ)
    const rows = items.map((item) => ({
      'کد پرسنلی': item.personnel.personnelCode,
      'نام و نام خانوادگی': `${item.personnel.firstName} ${item.personnel.lastName}`,
      'تأمین‌کننده': item.supplier.name,
      'شماره فاکتور': item.invoiceNumber,
      'مانده': Number(item.remainingAmount),
      'تعداد اقساط': item.installmentCount,
      'مبلغ این ماه': Number(item.monthAmount),
      'مبلغ جاری (قسط)': Number(item.installmentValue),
      'کد PXD': item.pxdCode,
    }))
    return NextResponse.json({ success: true, data: rows, total: rows.length })
  }

  // حالت پیش‌فرض: تجمیع به ازای هر پرسنل (فرمت ارسال به امور مالی)
  const aggregated = aggregateByPersonnel(items)

  const rows = aggregated.map((agg, i) => ({
    'ردیف': i + 1,
    'نام و نام خانوادگی': agg.fullName,
    'شماره پرسنلی': agg.personnelCode,
    'PXD': agg.pxdCode,
    'تعداد اقساط': agg.installmentCount,
    'مبلغ این ماه': agg.monthAmount,
    'مبلغ جاری': agg.installmentValue,
    'مانده قابل کسر': agg.remainingAmount,
    'توضیحات': agg.notes.join(' | '),
  }))

  if (download) {
    const csv = buildCsv(rows)
    const filename = `payroll-${period ?? 'all'}.csv`
    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    })
  }

  return NextResponse.json({ success: true, data: rows, total: rows.length })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('سازمان مشخص نشده', 400)
  const body = await req.json()
  const period = body?.period
  if (!period) return jsonError('period الزامی است', 422)

  const start = new Date(`${period}-01`)
  const end = new Date(start.getFullYear(), start.getMonth() + 1, 1)

  const aggregate = await db.installment.aggregate({
    where: {
      ...(organizationId ? { organizationId } : {}),
      invoiceDate: { gte: start, lt: end },
      status: { notIn: ['CANCELLED'] },
    },
    _sum: { installmentValue: true, monthAmount: true, remainingAmount: true },
    _count: true,
  })

  const totalAmount = Number(aggregate._sum.installmentValue ?? 0) +
                     Number(aggregate._sum.monthAmount ?? 0)

  const fileName = `payroll-${period}.csv`
  const record = await db.payrollExport.upsert({
    where: { organizationId_period: { organizationId, period } },
    update: {
      fileName,
      itemCount: aggregate._count,
      totalAmount,
      exportedAt: new Date(),
    },
    create: {
      organizationId,
      period,
      fileName,
      filePath: `/exports/${fileName}`,
      itemCount: aggregate._count,
      totalAmount,
    },
  })

  return NextResponse.json({ success: true, data: record }, { status: 201 })
}
