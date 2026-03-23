import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireOrganizationId, requireSession } from '@/lib/api-helpers'

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('سازمان مشخص نشده', 400)

  const period = req.nextUrl.searchParams.get('period')
  const items = await db.installment.findMany({
    where: { organizationId, ...(period ? { invoiceDate: { gte: new Date(`${period}-01`) } } : {}) },
    include: { personnel: true, supplier: true },
    orderBy: { invoiceDate: 'desc' },
  })

  const rows = items.map((item) => ({
    personnelCode: item.personnel.personnelCode,
    nationalCode: item.personnel.nationalCode,
    fullName: `${item.personnel.firstName} ${item.personnel.lastName}`,
    supplier: item.supplier.name,
    invoiceNumber: item.invoiceNumber,
    installmentValue: Number(item.installmentValue),
    currentMonth: item.currentMonth,
    pxdCode: item.pxdCode,
  }))

  return NextResponse.json({ success: true, data: rows })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('سازمان مشخص نشده', 400)
  const body = await req.json()
  const period = body?.period
  if (!period) return jsonError('period الزامی است', 422)

  const aggregate = await db.installment.aggregate({
    where: { organizationId },
    _sum: { installmentValue: true },
    _count: true,
  })

  const record = await db.payrollExport.upsert({
    where: { organizationId_period: { organizationId, period } },
    update: {
      fileName: `payroll-${period}.json`,
      itemCount: aggregate._count,
      totalAmount: aggregate._sum.installmentValue ?? 0,
      exportedAt: new Date(),
    },
    create: {
      organizationId,
      period,
      fileName: `payroll-${period}.json`,
      filePath: null,
      itemCount: aggregate._count,
      totalAmount: aggregate._sum.installmentValue ?? 0,
    },
  })

  return NextResponse.json({ success: true, data: record }, { status: 201 })
}
