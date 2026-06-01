import { PrismaClient as PayrollPrismaClient } from '@prisma/payroll-client'

const prisma = new PayrollPrismaClient()

const DEFAULT_COLUMNS = [
  // Benefits (حقوق و مزایا)
  { fieldName: 'monthlySalary', fieldLabel: 'مزد ماهانه', category: 'benefits', sortOrder: 1 },
  { fieldName: 'workerBenefit', fieldLabel: 'بن کارگری', category: 'benefits', sortOrder: 2 },
  { fieldName: 'housingBenefit', fieldLabel: 'حق مسکن', category: 'benefits', sortOrder: 3 },
  { fieldName: 'childrenBenefit', fieldLabel: 'حق اولاد', category: 'benefits', sortOrder: 4 },
  { fieldName: 'overtimeAmount', fieldLabel: 'اضافه کار', category: 'benefits', sortOrder: 5 },
  { fieldName: 'marriageBenefit', fieldLabel: 'حق تاهل', category: 'benefits', sortOrder: 6 },
  { fieldName: 'attractionBonus', fieldLabel: 'فوق العاده جذب', category: 'benefits', sortOrder: 7 },
  { fieldName: 'attraction45', fieldLabel: 'حق جذب 45%', category: 'benefits', sortOrder: 8 },
  { fieldName: 'attraction35', fieldLabel: 'حق جذب 35%', category: 'benefits', sortOrder: 9 },
  { fieldName: 'fridayWorkAmount', fieldLabel: 'جمعه کاری', category: 'benefits', sortOrder: 10 },
  { fieldName: 'holidayWorkAmount', fieldLabel: 'تعطیل کاری', category: 'benefits', sortOrder: 11 },
  { fieldName: 'missionAmount', fieldLabel: 'ماموریت بی توقف', category: 'benefits', sortOrder: 12 },
  { fieldName: 'miscellaneous', fieldLabel: 'متفرقه', category: 'benefits', sortOrder: 13 },

  // Additional Benefits (مزایای اضافی)
  { fieldName: 'foodSupplement', fieldLabel: 'متمم غذا', category: 'additionalBenefits', sortOrder: 14 },
  { fieldName: 'foodAllowance', fieldLabel: 'کمک هزینه غذا', category: 'additionalBenefits', sortOrder: 15 },
  { fieldName: 'sportsAllowance', fieldLabel: 'سرانه ورزش', category: 'additionalBenefits', sortOrder: 16 },
  { fieldName: 'transportAllowance', fieldLabel: 'ایاب و ذهاب', category: 'additionalBenefits', sortOrder: 17 },
  { fieldName: 'schoolAllowance', fieldLabel: 'بازگشایی مدارس', category: 'additionalBenefits', sortOrder: 18 },
  { fieldName: 'kindergartenAllowance', fieldLabel: 'مهد کودک', category: 'additionalBenefits', sortOrder: 19 },
  { fieldName: 'birthBonus', fieldLabel: 'پاداش فرزندآوری', category: 'additionalBenefits', sortOrder: 20 },
  { fieldName: 'religiousBonus', fieldLabel: 'اعیاد شعبانیه', category: 'additionalBenefits', sortOrder: 21 },
  { fieldName: 'bonCardTotal', fieldLabel: 'بن کارت', category: 'additionalBenefits', sortOrder: 22 },
  { fieldName: 'culturalBonus', fieldLabel: 'شورای فرهنگی', category: 'additionalBenefits', sortOrder: 23 },

  // Salary Deductions (کسورات حقوق)
  { fieldName: 'incomeTax', fieldLabel: 'مالیات', category: 'salaryDeductions', sortOrder: 24 },
  { fieldName: 'socialInsurance', fieldLabel: 'بیمه تامین اجتماعی', category: 'salaryDeductions', sortOrder: 25 },
  { fieldName: 'assistance', fieldLabel: 'مساعده', category: 'salaryDeductions', sortOrder: 26 },
  { fieldName: 'clothingDeduction', fieldLabel: 'کسورات البسه', category: 'salaryDeductions', sortOrder: 27 },
  { fieldName: 'alimony', fieldLabel: 'مهریه', category: 'salaryDeductions', sortOrder: 28 },
  { fieldName: 'childSupport', fieldLabel: 'نفقه', category: 'salaryDeductions', sortOrder: 29 },
  { fieldName: 'supplementaryInsuranceVoluntary', fieldLabel: 'بیمه تکمیلی غیرتعهدی', category: 'salaryDeductions', sortOrder: 30 },
  { fieldName: 'supplementaryInsuranceCommitted', fieldLabel: 'بیمه تکمیلی تعهدی', category: 'salaryDeductions', sortOrder: 31 },

  // Benefit Deductions (کسورات مزایا)
  { fieldName: 'gasCardTax', fieldLabel: 'مالیات گاز کارت', category: 'benefitDeductions', sortOrder: 32 },

  // Payment (پرداخت)
  { fieldName: 'totalIncome', fieldLabel: 'کل دریافتی', category: 'payment', sortOrder: 33 },
  { fieldName: 'totalDeductions', fieldLabel: 'جمع کسورات', category: 'payment', sortOrder: 34 },
  { fieldName: 'netPay', fieldLabel: 'خالص پرداختی', category: 'payment', sortOrder: 35 },
  { fieldName: 'gasCardGrandTotal', fieldLabel: 'جمع مزایا', category: 'payment', sortOrder: 36 },
  { fieldName: 'gasCardNet', fieldLabel: 'پرداختی مزایا', category: 'payment', sortOrder: 37 },
]

async function seedColumns() {
  console.log('🌱 Seeding default payroll columns...')

  const contracts = await prisma.payrollContract.findMany({
    select: { id: true, name: true }
  })

  if (contracts.length === 0) {
    console.log('⚠️  No contracts found. Skipping seed.')
    return
  }

  for (const contract of contracts) {
    console.log(`📋 Seeding columns for contract: ${contract.name}`)
    
    const data = DEFAULT_COLUMNS.map(col => ({
      ...col,
      contractId: contract.id,
      isCustom: false,
      isActive: true,
      dataType: 'number',
    }))

    const result = await prisma.payrollColumnConfig.createMany({
      data,
      skipDuplicates: true,
    })

    console.log(`   ✅ Created ${result.count} columns`)
  }

  console.log('✅ Seed completed!')
}

seedColumns()
  .catch((e) => {
    console.error('❌ Seed failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
