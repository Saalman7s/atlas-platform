import * as XLSX from 'xlsx'

interface MonthlyPayrollWithItems {
  id: string
  month: number
  year: number
  workDays: number
  status: string
  contract: {
    id: string
    name: string
  }
  payrollItems: Array<{
    id: string
    personnelCode: string
    nationalCode: string
    firstName: string
    lastName: string
    isMarried: boolean
    workDays: number
    workDaysPercent: number
    vacationDays: number
    jobWage: number
    seniority: number
    baseWage: number
    monthlySalary: number
    workerBenefit: number
    housingBenefit: number
    childrenCount: number
    childrenBenefit: number
    overtimeHours: number
    overtimeHourlyRate: number
    overtimeAmount: number
    marriageBenefit: number
    attractionBonusDays: number
    attractionBonus: number
    attraction45: number
    attraction35: number
    fridayWorkDays: number
    fridayWorkAmount: number
    holidayWorkDays: number
    holidayWorkAmount: number
    missionDays: number
    missionAmount: number
    miscellaneous: number
    totalIncome: number
    incomeTax: number
    socialInsurance: number
    assistance: number
    clothingDeduction: number
    alimony: number
    childSupport: number
    supplementaryInsuranceVoluntaryCount: number
    supplementaryInsuranceVoluntary: number
    supplementaryInsuranceCommittedCount: number
    supplementaryInsuranceCommitted: number
    totalDeductions: number
    netPay: number
    eidBonus: number
    seniorityBonus: number
    bankAccount: string
    foodSupplement: number
    foodAllowance: number
    sportsAllowance: number
    transportAllowance: number
    schoolAllowance: number
    kindergartenAllowance: number
    birthBonus: number
    religiousBonus: number
    gasCardTotal: number
    bonCardTotal: number
    culturalBonus: number
    gasCardGrandTotal: number
    gasCardTax: number
    gasCardDeductions: number
    gasCardNet: number
  }>
}

const MONTH_NAMES = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
]

function getMonthName(month: number): string {
  return MONTH_NAMES[month - 1] || 'نامشخص'
}

export async function exportMonthlyPayrollToExcel(data: MonthlyPayrollWithItems): Promise<Buffer> {
  const wb = XLSX.utils.book_new()
  const monthName = getMonthName(data.month)

  const payrollSheet = createPayrollSheet(data)
  XLSX.utils.book_append_sheet(wb, payrollSheet, `حقوق ${monthName}`)

  const gasCardSheet = createGasCardSheet(data)
  XLSX.utils.book_append_sheet(wb, gasCardSheet, `گازکارت ${monthName}`)

  const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })
  return buffer
}

function createPayrollSheet(data: MonthlyPayrollWithItems): XLSX.WorkSheet {
  const rows: any[][] = []

  rows.push([`حقوق ${getMonthName(data.month)} ${data.year} - ${data.contract.name}`])

  rows.push([
    'ردیف', 'کد پرسنلی', 'کد ملی', 'نام', 'نام خانوادگی', 'متاهل', 'روز کار', 'درصد کار',
    'مرخصی', 'حق شغل', 'سنوات', 'حقوق پایه', 'حقوق ماهانه', 'مزایای کارگری', 'مزایای مسکن',
    'تعداد فرزند', 'مزایای فرزند', 'ساعت اضافه‌کار', 'نرخ ساعتی', 'مبلغ اضافه‌کار',
    'مزایای ازدواج', 'روز جذب', 'مبلغ جذب', 'جذب 45%', 'جذب 35%', 'روز جمعه', 'مبلغ جمعه',
    'روز تعطیل', 'مبلغ تعطیل', 'روز ماموریت', 'مبلغ ماموریت', 'متفرقه', 'جمع درآمد',
    'مالیات', 'بیمه', 'کمک', 'کسر لباس', 'نفقه', 'حضانت', 'تعداد بیمه تکمیلی اختیاری',
    'بیمه تکمیلی اختیاری', 'تعداد بیمه تکمیلی متعهد', 'بیمه تکمیلی متعهد', 'جمع کسورات',
    'خالص پرداختی', 'عیدی', 'پاداش سنوات', 'شماره حساب'
  ])

  data.payrollItems.forEach((item, index) => {
    rows.push([
      index + 1, item.personnelCode, item.nationalCode, item.firstName, item.lastName,
      item.isMarried ? 'بله' : 'خیر', item.workDays, item.workDaysPercent, item.vacationDays,
      item.jobWage, item.seniority, item.baseWage, item.monthlySalary, item.workerBenefit,
      item.housingBenefit, item.childrenCount, item.childrenBenefit, item.overtimeHours,
      item.overtimeHourlyRate, item.overtimeAmount, item.marriageBenefit, item.attractionBonusDays,
      item.attractionBonus, item.attraction45, item.attraction35, item.fridayWorkDays,
      item.fridayWorkAmount, item.holidayWorkDays, item.holidayWorkAmount, item.missionDays,
      item.missionAmount, item.miscellaneous, item.totalIncome, item.incomeTax, item.socialInsurance,
      item.assistance, item.clothingDeduction, item.alimony, item.childSupport,
      item.supplementaryInsuranceVoluntaryCount, item.supplementaryInsuranceVoluntary,
      item.supplementaryInsuranceCommittedCount, item.supplementaryInsuranceCommitted,
      item.totalDeductions, item.netPay, item.eidBonus, item.seniorityBonus, item.bankAccount
    ])
  })

  const ws = XLSX.utils.aoa_to_sheet(rows)
  ws['!cols'] = Array(48).fill({ wch: 12 })
  return ws
}

function createGasCardSheet(data: MonthlyPayrollWithItems): XLSX.WorkSheet {
  const rows: any[][] = []

  rows.push([`گازکارت ${getMonthName(data.month)} ${data.year} - ${data.contract.name}`])

  rows.push([
    'ردیف', 'نام خانوادگی', 'مکمل غذایی', 'بن غذا', 'ورزش', 'ایاب و ذهاب', 'مدرسه',
    'مهدکودک', 'تولد', 'مذهبی', 'جمع گازکارت', 'جمع بن کارت', 'فرهنگی', 'جمع کل گازکارت',
    'مالیات گازکارت', 'کسورات گازکارت', 'خالص گازکارت', 'شماره حساب'
  ])

  data.payrollItems.forEach((item, index) => {
    rows.push([
      index + 1, item.lastName, item.foodSupplement, item.foodAllowance, item.sportsAllowance,
      item.transportAllowance, item.schoolAllowance, item.kindergartenAllowance, item.birthBonus,
      item.religiousBonus, item.gasCardTotal, item.bonCardTotal, item.culturalBonus,
      item.gasCardGrandTotal, item.gasCardTax, item.gasCardDeductions, item.gasCardNet, item.bankAccount
    ])
  })

  const ws = XLSX.utils.aoa_to_sheet(rows)
  ws['!cols'] = Array(18).fill({ wch: 14 })
  return ws
}
