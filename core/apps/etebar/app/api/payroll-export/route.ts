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

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = getOrgFilter(user)

  const period = req.nextUrl.searchParams.get('period')
  const download = req.nextUrl.searchParams.get('download') === 'true'

  let dateFilter = {}
  if (period) {
    const start = new Date(`${period}-01`)
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 1)
    dateFilter = { invoiceDate: { gte: start, lt: end } }
  }

  const items = await db.installment.findMany({
    where: { ...(organizationId ? { organizationId } : {}), ...dateFilter },
    include: { personnel: true, supplier: true },
    orderBy: { invoiceDate: 'desc' },
  })

  const rows = items.map((item) => ({
    'کد پرسنلی': item.personnel.personnelCode,
    'کد ملی': item.personnel.nationalCode,
    'نام و نام خانوادگی': `${item.personnel.firstName} ${item.personnel.lastName}`,
    'تأمین‌کننده': item.supplier.name,
    'شماره فاکتور': item.invoiceNumber,
    'مبلغ قسط': Number(item.installmentValue),
    'شماره قسط جاری': item.currentMonth,
    'کد PXD': item.pxdCode,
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
    where: { ...(organizationId ? { organizationId } : {}), invoiceDate: { gte: start, lt: end } },
    _sum: { installmentValue: true },
    _count: true,
  })

  const fileName = `payroll-${period}.csv`
  const record = await db.payrollExport.upsert({
    where: { organizationId_period: { organizationId, period } },
    update: {
      fileName,
      itemCount: aggregate._count,
      totalAmount: aggregate._sum.installmentValue ?? 0,
      exportedAt: new Date(),
    },
    create: {
      organizationId,
      period,
      fileName,
      filePath: `/exports/${fileName}`,
      itemCount: aggregate._count,
      totalAmount: aggregate._sum.installmentValue ?? 0,
    },
  })

  return NextResponse.json({ success: true, data: record }, { status: 201 })
}
