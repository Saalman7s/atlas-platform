export interface InstallmentRow {
  number: number
  dueDate: string
  amount: number
  interestAmount: number
  principalAmount: number
  remainingBalance: number
}

export interface InstallmentSummary {
  rows: InstallmentRow[]
  totalPayment: number
  totalInterest: number
  totalPrincipal: number
  installmentAmount: number
  lastInstallmentAmount: number
  endDate: string
}

export function addMonthsJalali(jalaliDate: string, months: number): string {
  const parts = jalaliDate.split('/').map(Number)
  let [year, month, day] = parts
  month += months
  while (month > 12) { month -= 12; year += 1 }
  if (month <= 6 && day > 31) day = 31
  if (month >= 7 && month <= 11 && day > 30) day = 30
  if (month === 12 && day > 29) day = 29
  return `${year}/${String(month).padStart(2, '0')}/${String(day).padStart(2, '0')}`
}

export function calculateInstallments(
  totalAmount: number,
  installmentCount: number,
  interestRate: number,
  startDateJalali: string,
): InstallmentSummary {
  const empty: InstallmentSummary = {
    rows: [], totalPayment: 0, totalInterest: 0, totalPrincipal: 0,
    installmentAmount: 0, lastInstallmentAmount: 0, endDate: '',
  }
  if (!totalAmount || !installmentCount || !startDateJalali) return empty

  const monthlyRate = interestRate / 100 / 12
  let monthlyPayment: number

  if (monthlyRate === 0) {
    monthlyPayment = Math.floor(totalAmount / installmentCount)
  } else {
    monthlyPayment = Math.round(
      (totalAmount * monthlyRate * Math.pow(1 + monthlyRate, installmentCount)) /
      (Math.pow(1 + monthlyRate, installmentCount) - 1),
    )
  }

  const rows: InstallmentRow[] = []
  let remainingBalance = totalAmount
  let totalInterest = 0
  let totalPrincipal = 0

  for (let i = 1; i <= installmentCount; i++) {
    const interestAmount = Math.round(remainingBalance * monthlyRate)
    let principalAmount = monthlyPayment - interestAmount
    if (i === installmentCount) {
      principalAmount = remainingBalance
      monthlyPayment = principalAmount + interestAmount
    }
    remainingBalance = Math.max(0, remainingBalance - principalAmount)
    totalInterest += interestAmount
    totalPrincipal += principalAmount
    rows.push({
      number: i,
      dueDate: addMonthsJalali(startDateJalali, i),
      amount: principalAmount + interestAmount,
      interestAmount,
      principalAmount,
      remainingBalance,
    })
  }

  return {
    rows,
    totalPayment: totalPrincipal + totalInterest,
    totalInterest,
    totalPrincipal,
    installmentAmount: rows[0]?.amount ?? 0,
    lastInstallmentAmount: rows[rows.length - 1]?.amount ?? 0,
    endDate: rows[rows.length - 1]?.dueDate ?? '',
  }
}
