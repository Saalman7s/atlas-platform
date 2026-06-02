import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import * as fuzzball from 'fuzzball'

// Auto-detect common columns
const AUTO_DETECT: Record<string, string> = {
  'کد ملی': 'nationalCode',
  'نام': 'firstName',
  'نام خانوادگی': 'lastName',
  'مزد مبنا': 'baseWage',
  'مزد شغل': 'jobWage',
  'سنوات': 'seniority',
  'روزکار': 'workDays',
  'اضافه کار': 'overtimeAmount',
  'حق مسکن': 'housingBenefit',
  'حق اولاد': 'childrenBenefit',
  'تعداد اولاد': 'childrenCount',
  'بن کارگری': 'workerBenefit',
  'حق تاهل': 'marriageBenefit',
  'مالیات': 'incomeTax',
  'بیمه تامین اجتماعی': 'socialInsurance',
  'بیمه': 'socialInsurance',
  'خالص پرداختی': 'netPay',
  'پرداختی': 'netPay',
  'کل دریافتی': 'totalIncome',
  'جمع کسورات': 'totalDeductions',
}

// All PayrollItem numeric fields
const PAYROLL_FIELDS = [
  'workDays', 'vacationDays', 'overtimeHours', 'fridayWorkDays', 'holidayWorkDays', 'missionDays',
  'jobWage', 'seniority', 'baseWage', 'monthlySalary',
  'workerBenefit', 'housingBenefit', 'childrenCount', 'childrenBenefit', 'overtimeAmount',
  'marriageBenefit', 'attractionBonus', 'attraction45', 'attraction35',
  'fridayWorkAmount', 'holidayWorkAmount', 'missionAmount', 'miscellaneous',
  'foodSupplement', 'foodAllowance', 'sportsAllowance', 'transportAllowance',
  'schoolAllowance', 'kindergartenAllowance', 'birthBonus', 'religiousBonus',
  'gasCardTotal', 'bonCardTotal', 'culturalBonus', 'gasCardGrandTotal', 'gasCardTax', 'gasCardNet',
  'totalIncome', 'incomeTax', 'socialInsurance', 'assistance', 'clothingDeduction',
  'alimony', 'childSupport', 'supplementaryInsuranceVoluntary', 'supplementaryInsuranceCommitted',
  'totalDeductions', 'netPay', 'eidBonus', 'seniorityBonus'
]

function parseNumber(value: any): number {
  if (value === null || value === undefined || value === '') return 0
  const num = parseFloat(String(value).replace(/,/g, ''))
  return isNaN(num) ? 0 : num
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'غیرمجاز' }, { status: 401 })
    }

    const body = await req.json()
    const {
      selectedSheets,
      columnMapping,
      autoCreatePersonnel,
      useFuzzyMatch,
    } = body

    if (!selectedSheets || !columnMapping) {
      return NextResponse.json({ error: 'اطلاعات ناقص است' }, { status: 400 })
    }

    // Get import record
    const importRecord = await db.payrollImport.findUnique({
      where: { id },
    })

    if (!importRecord) {
      return NextResponse.json({ error: 'رکورد یافت نشد' }, { status: 404 })
    }

    if (importRecord.status !== 'PENDING') {
      return NextResponse.json(
        { error: 'این رکورد قبلاً پردازش شده است' },
        { status: 400 }
      )
    }

    // Update status to PROCESSING
    await db.payrollImport.update({
      where: { id },
      data: { status: 'PROCESSING', columnMapping },
    })

    const report = importRecord.report as any
    const sheets = report.sheets as Array<{ name: string; headers: string[]; rows: any[][] }>

    // Fetch column configs for this contract
    const columnConfigs = await db.payrollColumnConfig.findMany({
      where: { 
        contractId: importRecord.contractId,
        isActive: true 
      },
    })

    // Separate system and custom fields
    const systemFields = columnConfigs
      .filter(c => !c.isCustom)
      .map(c => c.fieldName)

    const customFields = columnConfigs
      .filter(c => c.isCustom)
      .map(c => c.fieldName)

    let totalCreated = 0
    let totalUpdated = 0
    let totalSkipped = 0
    let totalErrors = 0
    let autoCreatedPersonnel = 0

    // Process in transaction
    await db.$transaction(async (tx) => {
      // Get or create MonthlyPayroll
      let monthlyPayroll = await tx.monthlyPayroll.findFirst({
        where: {
          contractId: importRecord.contractId,
          month: importRecord.month,
          year: importRecord.year,
        },
      })

      if (!monthlyPayroll) {
        monthlyPayroll = await tx.monthlyPayroll.create({
          data: {
            contractId: importRecord.contractId,
            month: importRecord.month,
            year: importRecord.year,
            status: 'DRAFT',
          },
        })
      }

      // Process each selected sheet
      for (const sheetName of selectedSheets) {
        const sheet = sheets.find((s) => s.name === sheetName)
        if (!sheet) continue

        const sheetMapping = columnMapping[sheetName] || {}
        const { headers, rows } = sheet

        for (let i = 0; i < rows.length; i++) {
          const row = rows[i]
          const rowData: Record<string, any> = {}

          // Map columns
          headers.forEach((header, idx) => {
            const fieldKey = sheetMapping[header]
            if (fieldKey && fieldKey !== 'ignore') {
              rowData[fieldKey] = row[idx]
            }
          })

          // Extract personnel identifiers
          const nationalCode = rowData.nationalCode ? String(rowData.nationalCode).trim() : null
          const firstName = rowData.firstName ? String(rowData.firstName).trim() : null
          const lastName = rowData.lastName ? String(rowData.lastName).trim() : null

          if (!nationalCode && (!firstName || !lastName)) {
            totalSkipped++
            continue
          }

          // Find or create personnel
          let personnel = null

          if (nationalCode) {
            personnel = await tx.payrollPersonnel.findFirst({
              where: { contractId: importRecord.contractId, nationalCode },
            })
          }

          // Fuzzy match by name
          if (!personnel && useFuzzyMatch && firstName && lastName) {
            const candidates = await tx.payrollPersonnel.findMany({
              where: {
                contractId: importRecord.contractId,
                firstName: { contains: firstName },
                lastName: { contains: lastName },
              },
            })

            const searchName = `${firstName} ${lastName}`
            let bestMatch = null
            let bestScore = 0

            for (const candidate of candidates) {
              const candidateName = `${candidate.firstName} ${candidate.lastName}`
              const score = fuzzball.ratio(searchName, candidateName)
              if (score > bestScore && score >= 80) {
                bestScore = score
                bestMatch = candidate
              }
            }

            personnel = bestMatch
          }

          // Auto-create personnel
          if (!personnel && autoCreatePersonnel && firstName && lastName) {
            personnel = await tx.payrollPersonnel.create({
              data: {
                contractId: importRecord.contractId,
                firstName,
                lastName,
                nationalCode: nationalCode || `AUTO-${Date.now()}-${i}`,
                mobile: '',
                personnelCode: `AUTO-${Date.now()}-${i}`,
                joinDate: new Date(),
                isActive: true,
              },
            })
            autoCreatedPersonnel++
          }

          if (!personnel) {
            totalSkipped++
            continue
          }

          // Build PayrollItem data
          const itemData: any = {
            monthlyPayrollId: monthlyPayroll.id,
            personnelId: personnel.id,
          }

          // Map system fields to direct columns
          systemFields.forEach((field) => {
            if (rowData[field] !== undefined) {
              itemData[field] = parseNumber(rowData[field])
            }
          })

          // Map custom fields to metadata
          const metadata: Record<string, any> = {}
          customFields.forEach((field) => {
            if (rowData[field] !== undefined) {
              metadata[field] = parseNumber(rowData[field])
            }
          })

          // Set defaults for required fields
          if (!itemData.workDays) itemData.workDays = 30
          if (!itemData.jobWage) itemData.jobWage = 0
          if (!itemData.seniority) itemData.seniority = 0
          if (!itemData.baseWage) itemData.baseWage = itemData.jobWage + itemData.seniority
          if (!itemData.monthlySalary) itemData.monthlySalary = itemData.baseWage
          if (!itemData.totalIncome) itemData.totalIncome = itemData.monthlySalary
          if (!itemData.totalDeductions) itemData.totalDeductions = 0
          if (!itemData.netPay) itemData.netPay = itemData.totalIncome - itemData.totalDeductions

          // Also store unmapped columns in metadata
          headers.forEach((header, idx) => {
            const fieldKey = sheetMapping[header]
            if (!fieldKey || fieldKey === 'ignore') {
              metadata[header] = row[idx]
            }
          })
          if (Object.keys(metadata).length > 0) {
            itemData.metadata = metadata
          }

          // Upsert PayrollItem
          try {
            await tx.payrollItem.upsert({
              where: {
                monthlyPayrollId_personnelId: {
                  monthlyPayrollId: monthlyPayroll.id,
                  personnelId: personnel.id,
                },
              },
              create: itemData,
              update: itemData,
            })
            totalCreated++
          } catch (error: any) {
            console.error(`Error creating PayrollItem for personnel ${personnel.id}:`, error)
            totalErrors++
          }
        }
      }

      // Update import record
      await tx.payrollImport.update({
        where: { id },
        data: {
          status: 'COMPLETED',
          processedAt: new Date(),
          monthlyPayrollId: monthlyPayroll.id,
          summary: {
            total: (selectedSheets as string[]).reduce((sum: number, name: string) => {
              const sheet = sheets.find((s) => s.name === name)
              return sum + (sheet?.rows.length || 0)
            }, 0 as number),
            created: totalCreated,
            updated: totalUpdated,
            skipped: totalSkipped,
            errors: totalErrors,
            autoCreatedPersonnel,
          },
        },
      })
    })

    return NextResponse.json({
      success: true,
      summary: {
        total: (selectedSheets as string[]).reduce((sum: number, name: string) => {
          const sheet = sheets.find((s) => s.name === name)
          return sum + (sheet?.rows.length || 0)
        }, 0 as number),
        created: totalCreated,
        updated: totalUpdated,
        skipped: totalSkipped,
        errors: totalErrors,
        autoCreatedPersonnel,
      },
    })
  } catch (error: any) {
    console.error('Process import error:', error)

    // Update status to FAILED
    try {
      await db.payrollImport.update({
        where: { id },
        data: {
          status: 'FAILED',
          errorMessage: error.message,
        },
      })
    } catch (updateError) {
      console.error('Failed to update import status:', updateError)
    }

    return NextResponse.json({ error: 'خطا در پردازش' }, { status: 500 })
  }
}
