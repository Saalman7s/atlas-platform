import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db as prisma } from '@/lib/db'
import { exportMonthlyPayrollToExcel } from '@/lib/excel-exporter'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params

    const monthlyPayroll = await prisma.monthlyPayroll.findUnique({
      where: { id },
      include: {
        contract: true,
        payrollItems: true
      }
    })

    if (!monthlyPayroll) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }

    const buffer = await exportMonthlyPayrollToExcel(monthlyPayroll as any)

    const filename = `payroll_${monthlyPayroll.year}_${monthlyPayroll.month}_${monthlyPayroll.contract.name}.xlsx`

    return new NextResponse(buffer as any, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${encodeURIComponent(filename)}"`
      }
    })
  } catch (error) {
    console.error('Export error:', error)
    return NextResponse.json({ error: 'Export failed' }, { status: 500 })
  }
}
