import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db as prisma } from '@/lib/db'
import { parsePayrollExcel, matchGasCardToPayroll } from '@/lib/excel-parser'

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  if (!['SUPER_ADMIN', 'ADMIN'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  try {
    const formData = await req.formData()
    const contractId = formData.get('contractId') as string
    const file = formData.get('file') as File | null

    if (!contractId || !file) {
      return NextResponse.json({ error: 'contractId و file الزامی هستند' }, { status: 400 })
    }

    // Verify contract exists
    const contract = await prisma.payrollContract.findUnique({ where: { id: contractId } })
    if (!contract) {
      return NextResponse.json({ error: 'پیمان یافت نشد' }, { status: 404 })
    }

    // Parse Excel file
    const buffer = Buffer.from(await file.arrayBuffer())
    const parsedData = parsePayrollExcel(buffer)

    // Check if monthly payroll already exists and handle replacement
    const existing = await prisma.monthlyPayroll.findUnique({
      where: {
        contractId_month_year: {
          contractId,
          month: parsedData.month,
          year: parsedData.year,
        },
      },
      include: {
        payrollItems: true,
      },
    })

    // If exists and user wants to replace, delete the old one
    const replaceExisting = formData.get('replaceExisting') === 'true'
    
    if (existing) {
      if (!replaceExisting) {
        // Return conflict with details about existing data
        return NextResponse.json(
          {
            error: 'ALREADY_EXISTS',
            message: `حقوق ${parsedData.month}/${parsedData.year} قبلاً ثبت شده است`,
            existingData: {
              id: existing.id,
              itemsCount: existing.payrollItems.length,
              status: existing.status,
            },
          },
          { status: 409 }
        )
      }
      
      // Delete existing monthly payroll (cascade will delete items)
      await prisma.monthlyPayroll.delete({
        where: { id: existing.id },
      })
    }

    // Match gas card data to payroll rows
    const gasCardMap = matchGasCardToPayroll(parsedData.payrollRows, parsedData.gasCardRows)

    // Get all personnel for this contract
    const personnelList = await prisma.payrollPersonnel.findMany({
      where: { contractId, isActive: true },
      select: { id: true, personnelCode: true, nationalCode: true },
    })

    const personnelMap = new Map(
      personnelList.map(p => [p.personnelCode, p.id])
    )

    // Prepare payroll items
    const payrollItems = []
    const unmatchedPersonnel = []
    const autoCreatedPersonnel: { personnelCode: string; name: string }[] = []

    for (const row of parsedData.payrollRows) {
      let personnelId = personnelMap.get(row.personnelCode)

      if (!personnelId) {
        if (row.nationalCode && row.nationalCode.trim() !== '') {
          // Auto-create personnel from Excel data
          const mobilePlaceholder = '091' + row.personnelCode.replace(/\D/g, '').padStart(8, '0').slice(-8)
          try {
            const created = await prisma.payrollPersonnel.create({
              data: {
                firstName: row.firstName,
                lastName: row.lastName,
                nationalCode: row.nationalCode.trim(),
                mobile: mobilePlaceholder,
                personnelCode: row.personnelCode,
                contractId,
                joinDate: new Date('2025-01-01'),
                isActive: true,
              },
            })
            personnelId = created.id
            personnelMap.set(row.personnelCode, created.id)
            autoCreatedPersonnel.push({
              personnelCode: row.personnelCode,
              name: `${row.firstName} ${row.lastName}`,
            })
          } catch {
            // If creation fails (e.g. duplicate nationalCode), look up existing by nationalCode
            const existing = await prisma.payrollPersonnel.findUnique({
              where: { nationalCode: row.nationalCode.trim() },
              select: { id: true },
            })
            if (existing) {
              personnelId = existing.id
              personnelMap.set(row.personnelCode, existing.id)
            } else {
              unmatchedPersonnel.push({
                personnelCode: row.personnelCode,
                name: `${row.firstName} ${row.lastName}`,
              })
              continue
            }
          }
        } else {
          unmatchedPersonnel.push({
            personnelCode: row.personnelCode,
            name: `${row.firstName} ${row.lastName}`,
          })
          continue
        }
      }

      const gasCard = gasCardMap.get(row.personnelCode)

      payrollItems.push({
        personnelId,
        workDays: row.workDays,
        workDaysPercent: row.workDaysPercent,
        vacationDays: row.vacationDays,
        overtimeHours: row.overtimeHours,
        fridayWorkDays: row.fridayWorkDays,
        holidayWorkDays: row.holidayWorkDays,
        missionDays: row.missionDays,
        jobWage: row.jobWage,
        seniority: row.seniority,
        baseWage: row.baseWage,
        monthlySalary: row.monthlySalary,
        workerBenefit: row.workerBenefit,
        housingBenefit: row.housingBenefit,
        childrenCount: row.childrenCount,
        childrenBenefit: row.childrenBenefit,
        overtimeAmount: row.overtimeAmount,
        marriageBenefit: row.marriageBenefit,
        attractionBonus: row.attractionBonus,
        attraction45: row.attraction45,
        attraction35: row.attraction35,
        fridayWorkAmount: row.fridayWorkAmount,
        holidayWorkAmount: row.holidayWorkAmount,
        missionAmount: row.missionAmount,
        miscellaneous: row.miscellaneous,
        foodSupplement: gasCard?.foodSupplement || 0,
        foodAllowance: gasCard?.foodAllowance || 0,
        sportsAllowance: gasCard?.sportsAllowance || 0,
        transportAllowance: gasCard?.transportAllowance || 0,
        schoolAllowance: gasCard?.schoolAllowance || 0,
        kindergartenAllowance: gasCard?.kindergartenAllowance || 0,
        birthBonus: gasCard?.birthBonus || 0,
        religiousBonus: gasCard?.religiousBonus || 0,
        gasCardTotal: gasCard?.gasCardTotal || 0,
        bonCardTotal: gasCard?.bonCardTotal || 0,
        culturalBonus: gasCard?.culturalBonus || 0,
        gasCardGrandTotal: gasCard?.gasCardGrandTotal || 0,
        gasCardTax: gasCard?.gasCardTax || 0,
        gasCardNet: gasCard?.gasCardNet || 0,
        totalIncome: row.totalIncome,
        incomeTax: row.incomeTax,
        socialInsurance: row.socialInsurance,
        assistance: row.assistance,
        clothingDeduction: row.clothingDeduction,
        alimony: row.alimony,
        childSupport: row.childSupport,
        supplementaryInsuranceVoluntary: row.supplementaryInsuranceVoluntary,
        supplementaryInsuranceCommitted: row.supplementaryInsuranceCommitted,
        totalDeductions: row.totalDeductions,
        netPay: row.netPay,
        eidBonus: row.eidBonus,
        seniorityBonus: row.seniorityBonus,
        bankAccount: row.bankAccount,
      })
    }

    // Create monthly payroll with items in a transaction
    const monthlyPayroll = await prisma.monthlyPayroll.create({
      data: {
        contractId,
        month: parsedData.month,
        year: parsedData.year,
        workDays: parsedData.workDays,
        status: 'draft',
        payrollItems: {
          create: payrollItems,
        },
      },
      include: {
        payrollItems: {
          include: {
            personnel: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                personnelCode: true,
              },
            },
          },
        },
      },
    })

    return NextResponse.json({
      success: true,
      data: monthlyPayroll,
      summary: {
        totalRows: parsedData.payrollRows.length,
        imported: payrollItems.length,
        unmatched: unmatchedPersonnel.length,
        unmatchedPersonnel,
        autoCreated: autoCreatedPersonnel.length,
        autoCreatedPersonnel,
      },
    })
  } catch (error: any) {
    console.error('Import error:', error)
    return NextResponse.json(
      { error: error.message || 'خطا در import فایل Excel' },
      { status: 500 }
    )
  }
}
