import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db as prisma } from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    if (!['SUPER_ADMIN', 'ADMIN'].includes(session.user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await req.json()
    const { monthlyPayrollId, personnelId, workDays, netPay, totalIncome, totalDeductions } = body

    if (!monthlyPayrollId || !personnelId) {
      return NextResponse.json({ error: 'monthlyPayrollId و personnelId الزامی هستند' }, { status: 400 })
    }

    const monthlyPayroll = await prisma.monthlyPayroll.findUnique({
      where: { id: monthlyPayrollId },
      select: { status: true, contractId: true, importMethod: true },
    })

    if (!monthlyPayroll) {
      return NextResponse.json({ error: 'حقوق ماهانه یافت نشد' }, { status: 404 })
    }

    if (monthlyPayroll.status !== 'draft') {
      return NextResponse.json({ error: 'افزودن پرسنل فقط در وضعیت پیش‌نویس امکان‌پذیر است' }, { status: 400 })
    }

    // Make sure personnel belongs to the same contract
    const personnel = await prisma.payrollPersonnel.findFirst({
      where: { id: personnelId, contractId: monthlyPayroll.contractId, deletedAt: null },
    })

    if (!personnel) {
      return NextResponse.json({ error: 'پرسنل یافت نشد یا متعلق به این پیمان نیست' }, { status: 404 })
    }

    // Check not already in this monthly payroll
    const existing = await prisma.payrollItem.findUnique({
      where: { monthlyPayrollId_personnelId: { monthlyPayrollId, personnelId } },
    })

    if (existing) {
      return NextResponse.json({ error: 'این پرسنل قبلاً در این دوره حقوقی ثبت شده است' }, { status: 409 })
    }

    const parsedWorkDays = Number(workDays) || 0
    const parsedNetPay = Number(netPay) || 0
    const parsedTotalIncome = Number(totalIncome) || parsedNetPay
    const parsedTotalDeductions = Number(totalDeductions) || 0

    const item = await prisma.payrollItem.create({
      data: {
        monthlyPayrollId,
        personnelId,
        workDays: parsedWorkDays,
        jobWage: 0,
        seniority: 0,
        baseWage: 0,
        monthlySalary: 0,
        totalIncome: parsedTotalIncome,
        totalDeductions: parsedTotalDeductions,
        netPay: parsedNetPay,
      },
      include: {
        personnel: {
          select: { id: true, firstName: true, lastName: true, personnelCode: true, nationalCode: true },
        },
      },
    })

    return NextResponse.json({ success: true, data: item }, { status: 201 })
  } catch (error) {
    console.error('Create payroll item error:', error)
    return NextResponse.json({ error: 'خطای سرور' }, { status: 500 })
  }
}
