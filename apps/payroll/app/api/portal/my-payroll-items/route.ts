import { NextRequest, NextResponse } from 'next/server'
import { db as prisma } from '@/lib/db'
import { getPersonnelSession } from '@/lib/auth-personnel'

export async function GET(req: NextRequest) {
  const session = await getPersonnelSession(req)
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const payrollItems = await prisma.payrollItem.findMany({
      where: {
        personnelId: session.personnelId,
      },
      select: {
        id: true,
        monthlyPayroll: {
          select: {
            month: true,
            year: true,
            importMethod: true,
          },
        },
        imageUrl: true,
        netPay: true,
        totalIncome: true,
        totalDeductions: true,
        createdAt: true,
      },
      orderBy: [{ createdAt: 'desc' }],
    })

    const data = payrollItems.map(item => ({
      id: item.id,
      month: item.monthlyPayroll.month,
      year: item.monthlyPayroll.year,
      isImage: item.monthlyPayroll.importMethod === 'image',
      hasImage: !!item.imageUrl,
      netPay: item.netPay,
      totalIncome: item.totalIncome,
      totalDeductions: item.totalDeductions,
      createdAt: item.createdAt,
    }))

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error('Error fetching payroll items:', error)
    return NextResponse.json({ error: 'Failed to fetch payroll items' }, { status: 500 })
  }
}
