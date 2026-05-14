import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSession } from '@/lib/api-helpers'
import * as XLSX from 'xlsx'

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const month = searchParams.get('month') || new Date().toISOString().slice(0, 7)
  
  const [year, monthNum] = month.split('-').map(Number)
  const startDate = new Date(year, monthNum - 1, 1)
  const endDate = new Date(year, monthNum, 1)

  const installments = await db.installment.findMany({
    where: {
      status: { in: ['PENDING', 'ACTIVE'] },
      createdAt: { gte: startDate, lt: endDate }
    },
    include: {
      personnel: { select: { firstName: true, lastName: true, personnelCode: true, nationalCode: true } },
      supplier: { select: { name: true } }
    },
    orderBy: { personnel: { personnelCode: 'asc' } }
  })

  const rows = installments.map((inst, idx) => ({
    'ردیف': idx + 1,
    'کد پرسنلی': inst.personnel.personnelCode || '',
    'نام و نام خانوادگی': `${inst.personnel.firstName} ${inst.personnel.lastName}`,
    'کد ملی': inst.personnel.nationalCode || '',
    'فروشگاه': inst.supplier.name,
    'شماره فاکتور': inst.invoiceNumber,
    'مبلغ این ماه': Number(inst.monthAmount || inst.installmentValue),
    'مانده قابل کسر': Number(inst.remainingAmount) - Number(inst.installmentValue),
    'قسط': `${inst.currentMonth}/${inst.installmentCount}`,
    'توضیحات': inst.description || ''
  }))

  const ws = XLSX.utils.json_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'اقساط')
  const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })

  const jalaliMonth = `${year - 621}-${String(monthNum).padStart(2, '0')}`

  return new NextResponse(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="installments-${jalaliMonth}.xlsx"`
    }
  })
}
