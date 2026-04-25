import * as XLSX from 'xlsx'

export interface ParsedPayrollRow {
  rowNumber: number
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
}

export interface ParsedGasCardRow {
  rowNumber: number
  fullName: string
  isInCity: boolean
  isMarried: boolean
  hasYoungChild: boolean
  childrenCount: number
  isHeadOfHousehold: boolean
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
  bankAccount: string
}

export interface ParsedPayrollData {
  month: number
  year: number
  workDays: number
  payrollRows: ParsedPayrollRow[]
  gasCardRows: ParsedGasCardRow[]
}

function getCellValue(worksheet: XLSX.WorkSheet, cell: string): any {
  const cellObj = worksheet[cell]
  if (!cellObj) return null
  return cellObj.v
}

function parseNumber(value: any): number {
  if (value === null || value === undefined || value === '') return 0
  const num = typeof value === 'number' ? value : parseFloat(String(value).replace(/,/g, ''))
  return isNaN(num) ? 0 : num
}

function parseInteger(value: any): number {
  if (value === null || value === undefined || value === '') return 0
  const num = typeof value === 'number' ? value : parseInt(String(value).replace(/,/g, ''))
  return isNaN(num) ? 0 : num
}

export function parsePayrollExcel(buffer: Buffer): ParsedPayrollData {
  const workbook = XLSX.read(buffer, { type: 'buffer' })
  
  // Check required sheets
  const requiredSheets = ['حقوق فروردین', 'گازکارت فروردین']
  const missingSheets = requiredSheets.filter(s => !workbook.SheetNames.includes(s))
  if (missingSheets.length > 0) {
    throw new Error(`شیت‌های زیر یافت نشد: ${missingSheets.join(', ')}`)
  }
  
  const payrollSheet = workbook.Sheets['حقوق فروردین']
  const gasCardSheet = workbook.Sheets['گازکارت فروردین']
  
  // Extract month, year, and work days from constants
  const workDays = parseInteger(getCellValue(payrollSheet, 'BC2')) || 31
  
  // Parse month/year from header (e.g., "فروردین ماه / سال 1405")
  const headerText = getCellValue(payrollSheet, 'BJ1') || ''
  const yearMatch = headerText.match(/\d{4}/)
  const year = yearMatch ? parseInt(yearMatch[0]) : 1405
  
  // Map Persian month names to numbers
  const monthNames: Record<string, number> = {
    'فروردین': 1, 'اردیبهشت': 2, 'خرداد': 3, 'تیر': 4,
    'مرداد': 5, 'شهریور': 6, 'مهر': 7, 'آبان': 8,
    'آذر': 9, 'دی': 10, 'بهمن': 11, 'اسفند': 12
  }
  let month = 1
  for (const [name, num] of Object.entries(monthNames)) {
    if (headerText.includes(name)) {
      month = num
      break
    }
  }
  
  const payrollRows: ParsedPayrollRow[] = []
  const gasCardRows: ParsedGasCardRow[] = []
  
  // Parse payroll sheet (starting from row 2, row 1 is header)
  const range = XLSX.utils.decode_range(payrollSheet['!ref'] || 'A1')
  for (let R = 1; R <= range.e.r; R++) {
    const rowNum = R + 1
    const personnelCode = getCellValue(payrollSheet, `B${rowNum}`)
    
    // Stop if no personnel code
    if (!personnelCode) break
    
    const row: ParsedPayrollRow = {
      rowNumber: rowNum,
      personnelCode: String(personnelCode),
      nationalCode: String(getCellValue(payrollSheet, `C${rowNum}`) || ''),
      firstName: String(getCellValue(payrollSheet, `D${rowNum}`) || ''),
      lastName: String(getCellValue(payrollSheet, `E${rowNum}`) || ''),
      isMarried: parseInteger(getCellValue(payrollSheet, `F${rowNum}`)) === 1,
      workDays: parseInteger(getCellValue(payrollSheet, `I${rowNum}`)),
      workDaysPercent: parseNumber(getCellValue(payrollSheet, `H${rowNum}`)),
      vacationDays: parseInteger(getCellValue(payrollSheet, `J${rowNum}`)),
      jobWage: parseNumber(getCellValue(payrollSheet, `K${rowNum}`)),
      seniority: parseNumber(getCellValue(payrollSheet, `L${rowNum}`)),
      baseWage: parseNumber(getCellValue(payrollSheet, `M${rowNum}`)),
      monthlySalary: parseNumber(getCellValue(payrollSheet, `N${rowNum}`)),
      workerBenefit: parseNumber(getCellValue(payrollSheet, `O${rowNum}`)),
      housingBenefit: parseNumber(getCellValue(payrollSheet, `P${rowNum}`)),
      childrenCount: parseInteger(getCellValue(payrollSheet, `Q${rowNum}`)),
      childrenBenefit: parseNumber(getCellValue(payrollSheet, `R${rowNum}`)),
      overtimeHours: parseInteger(getCellValue(payrollSheet, `S${rowNum}`)),
      overtimeHourlyRate: parseNumber(getCellValue(payrollSheet, `T${rowNum}`)),
      overtimeAmount: parseNumber(getCellValue(payrollSheet, `U${rowNum}`)),
      marriageBenefit: parseNumber(getCellValue(payrollSheet, `V${rowNum}`)),
      attractionBonusDays: parseInteger(getCellValue(payrollSheet, `G${rowNum}`)),
      attractionBonus: parseNumber(getCellValue(payrollSheet, `W${rowNum}`)),
      attraction45: parseNumber(getCellValue(payrollSheet, `Y${rowNum}`)),
      attraction35: parseNumber(getCellValue(payrollSheet, `AA${rowNum}`)),
      fridayWorkDays: parseInteger(getCellValue(payrollSheet, `AB${rowNum}`)),
      fridayWorkAmount: parseNumber(getCellValue(payrollSheet, `AC${rowNum}`)),
      holidayWorkDays: parseInteger(getCellValue(payrollSheet, `AD${rowNum}`)),
      holidayWorkAmount: parseNumber(getCellValue(payrollSheet, `AE${rowNum}`)),
      missionDays: parseInteger(getCellValue(payrollSheet, `AF${rowNum}`)),
      missionAmount: parseNumber(getCellValue(payrollSheet, `AG${rowNum}`)),
      miscellaneous: parseNumber(getCellValue(payrollSheet, `AH${rowNum}`)),
      totalIncome: parseNumber(getCellValue(payrollSheet, `AI${rowNum}`)),
      incomeTax: parseNumber(getCellValue(payrollSheet, `AJ${rowNum}`)),
      socialInsurance: parseNumber(getCellValue(payrollSheet, `AK${rowNum}`)),
      assistance: parseNumber(getCellValue(payrollSheet, `AL${rowNum}`)),
      clothingDeduction: parseNumber(getCellValue(payrollSheet, `AM${rowNum}`)),
      alimony: parseNumber(getCellValue(payrollSheet, `AN${rowNum}`)),
      childSupport: parseNumber(getCellValue(payrollSheet, `AO${rowNum}`)),
      supplementaryInsuranceVoluntaryCount: parseInteger(getCellValue(payrollSheet, `AP${rowNum}`)),
      supplementaryInsuranceVoluntary: parseNumber(getCellValue(payrollSheet, `AQ${rowNum}`)),
      supplementaryInsuranceCommittedCount: parseInteger(getCellValue(payrollSheet, `AR${rowNum}`)),
      supplementaryInsuranceCommitted: parseNumber(getCellValue(payrollSheet, `AS${rowNum}`)),
      totalDeductions: parseNumber(getCellValue(payrollSheet, `AT${rowNum}`)),
      netPay: parseNumber(getCellValue(payrollSheet, `AU${rowNum}`)),
      eidBonus: parseNumber(getCellValue(payrollSheet, `AV${rowNum}`)),
      seniorityBonus: parseNumber(getCellValue(payrollSheet, `AW${rowNum}`)),
      bankAccount: String(getCellValue(payrollSheet, `AX${rowNum}`) || ''),
    }
    
    payrollRows.push(row)
  }
  
  // Parse gas card sheet (starting from row 3, rows 1-2 are headers)
  const gasRange = XLSX.utils.decode_range(gasCardSheet['!ref'] || 'A1')
  for (let R = 2; R <= gasRange.e.r; R++) {
    const rowNum = R + 1
    const fullName = getCellValue(gasCardSheet, `B${rowNum}`)
    
    // Stop if no full name
    if (!fullName) break
    
    const row: ParsedGasCardRow = {
      rowNumber: rowNum,
      fullName: String(fullName).trim(),
      isInCity: parseInteger(getCellValue(gasCardSheet, `C${rowNum}`)) === 1,
      isMarried: parseInteger(getCellValue(gasCardSheet, `D${rowNum}`)) === 1,
      hasYoungChild: parseInteger(getCellValue(gasCardSheet, `E${rowNum}`)) === 1,
      childrenCount: parseInteger(getCellValue(gasCardSheet, `F${rowNum}`)),
      isHeadOfHousehold: parseInteger(getCellValue(gasCardSheet, `G${rowNum}`)) === 1,
      foodSupplement: parseNumber(getCellValue(gasCardSheet, `H${rowNum}`)),
      foodAllowance: parseNumber(getCellValue(gasCardSheet, `I${rowNum}`)),
      sportsAllowance: parseNumber(getCellValue(gasCardSheet, `J${rowNum}`)),
      transportAllowance: parseNumber(getCellValue(gasCardSheet, `K${rowNum}`)),
      schoolAllowance: parseNumber(getCellValue(gasCardSheet, `L${rowNum}`)),
      kindergartenAllowance: parseNumber(getCellValue(gasCardSheet, `M${rowNum}`)),
      birthBonus: parseNumber(getCellValue(gasCardSheet, `Q${rowNum}`)),
      religiousBonus: parseNumber(getCellValue(gasCardSheet, `R${rowNum}`)),
      gasCardTotal: parseNumber(getCellValue(gasCardSheet, `S${rowNum}`)),
      bonCardTotal: parseNumber(getCellValue(gasCardSheet, `T${rowNum}`)),
      culturalBonus: parseNumber(getCellValue(gasCardSheet, `U${rowNum}`)),
      gasCardGrandTotal: parseNumber(getCellValue(gasCardSheet, `V${rowNum}`)),
      gasCardTax: parseNumber(getCellValue(gasCardSheet, `W${rowNum}`)),
      gasCardDeductions: parseNumber(getCellValue(gasCardSheet, `X${rowNum}`)),
      gasCardNet: parseNumber(getCellValue(gasCardSheet, `Y${rowNum}`)),
      bankAccount: String(getCellValue(gasCardSheet, `Z${rowNum}`) || ''),
    }
    
    gasCardRows.push(row)
  }
  
  return {
    month,
    year,
    workDays,
    payrollRows,
    gasCardRows,
  }
}

/**
 * Normalize Persian text for fuzzy matching
 * - Remove extra spaces
 * - Remove diacritics (اعراب)
 * - Normalize Arabic characters to Persian
 */
function normalizeText(text: string): string {
  return text
    .trim()
    .replace(/\s+/g, ' ') // Multiple spaces to single space
    .replace(/[\u064B-\u065F]/g, '') // Remove diacritics
    .replace(/ي/g, 'ی') // Arabic ي to Persian ی
    .replace(/ك/g, 'ک') // Arabic ك to Persian ک
    .toLowerCase()
}

/**
 * Calculate similarity between two strings (0-1)
 */
function similarity(s1: string, s2: string): number {
  const longer = s1.length > s2.length ? s1 : s2
  const shorter = s1.length > s2.length ? s2 : s1
  if (longer.length === 0) return 1.0
  const editDistance = levenshteinDistance(longer, shorter)
  return (longer.length - editDistance) / longer.length
}

/**
 * Levenshtein distance algorithm
 */
function levenshteinDistance(s1: string, s2: string): number {
  const costs: number[] = []
  for (let i = 0; i <= s1.length; i++) {
    let lastValue = i
    for (let j = 0; j <= s2.length; j++) {
      if (i === 0) {
        costs[j] = j
      } else if (j > 0) {
        let newValue = costs[j - 1]
        if (s1.charAt(i - 1) !== s2.charAt(j - 1)) {
          newValue = Math.min(Math.min(newValue, lastValue), costs[j]) + 1
        }
        costs[j - 1] = lastValue
        lastValue = newValue
      }
    }
    if (i > 0) costs[s2.length] = lastValue
  }
  return costs[s2.length]
}

export function matchGasCardToPayroll(
  payrollRows: ParsedPayrollRow[],
  gasCardRows: ParsedGasCardRow[]
): Map<string, ParsedGasCardRow> {
  const gasCardMap = new Map<string, ParsedGasCardRow>()
  
  for (const payrollRow of payrollRows) {
    const payrollFullName = normalizeText(`${payrollRow.firstName} ${payrollRow.lastName}`)
    
    let bestMatch: ParsedGasCardRow | null = null
    let bestScore = 0
    
    for (const gasCard of gasCardRows) {
      const gasCardFullName = normalizeText(gasCard.fullName)
      
      // Exact match
      if (gasCardFullName === payrollFullName) {
        bestMatch = gasCard
        bestScore = 1.0
        break
      }
      
      // Fuzzy match with threshold 0.75 (75% similarity)
      const score = similarity(payrollFullName, gasCardFullName)
      if (score >= 0.75 && score > bestScore) {
        bestMatch = gasCard
        bestScore = score
      }
    }
    
    if (bestMatch) {
      gasCardMap.set(payrollRow.personnelCode, bestMatch)
    }
  }
  
  return gasCardMap
}
