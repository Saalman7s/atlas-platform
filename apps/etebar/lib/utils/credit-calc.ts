import { db } from '@/lib/db'
import { getCurrentMonthPayment } from './purchase-calc'

/**
 * محاسبه اعتبار باقیمانده ماهیانه پرسنل
 * 
 * فرمول: اعتبار باقیمانده = سقف ماهانه - (بدهی جاری + مجموع اقساط ماهیانه فعال)
 * 
 * @param personnelId - شناسه پرسنل
 * @returns اعتبار باقیمانده (تومان)
 */
export async function getAvailableCredit(personnelId: string): Promise<number> {
  // 1. دریافت آخرین CreditRequest تأیید شده
  const latestCredit = await db.creditRequest.findFirst({
    where: { 
      personnelId,
      status: 'APPROVED'
    },
    orderBy: { approvedAt: 'desc' },
    select: { 
      monthlyLimit: true,
      currentDebt: true
    }
  })
  
  if (!latestCredit) {
    throw new Error('اعتباری برای این پرسنل تخصیص داده نشده است')
  }
  
  // 2. محاسبه مجموع اقساط ماهیانه فعال
  const activeInstallments = await db.installment.findMany({
    where: {
      personnelId,
      status: { in: ['PENDING', 'ACTIVE'] }
    },
    select: {
      installmentValue: true,
      monthAmount: true,
      currentMonth: true,
      installmentCount: true
    }
  })
  
  const monthlyDeduction = activeInstallments.reduce((sum, inst) => {
    // فقط اگر قسط هنوز تمام نشده
    if (inst.currentMonth <= inst.installmentCount) {
      const payment = getCurrentMonthPayment(Number(inst.installmentValue), Number(inst.monthAmount), inst.currentMonth)
      return sum + payment
    }
    return sum
  }, 0)
  
  // 3. محاسبه اعتبار باقیمانده = سقف - (بدهی جاری + اقساط ماهیانه)
  const monthlyLimit = Number(latestCredit.monthlyLimit)
  const currentDebt = Number(latestCredit.currentDebt)
  const availableCredit = monthlyLimit - currentDebt - monthlyDeduction
  
  return Math.max(0, availableCredit)
}

/**
 * دریافت خلاصه اعتبار پرسنل شامل اقساط فعال
 */
export async function getCreditSummary(personnelId: string) {
  const personnel = await db.personnel.findUnique({
    where: { id: personnelId },
    select: { 
      firstName: true,
      lastName: true
    }
  })
  
  if (!personnel) {
    throw new Error('پرسنل یافت نشد')
  }
  
  // دریافت آخرین CreditRequest تأیید شده
  const latestCredit = await db.creditRequest.findFirst({
    where: { 
      personnelId,
      status: 'APPROVED'
    },
    orderBy: { approvedAt: 'desc' },
    select: { 
      monthlyLimit: true,
      currentDebt: true,
      remainingInst: true
    }
  })
  
  if (!latestCredit) {
    return {
      personnel: {
        name: `${personnel.firstName} ${personnel.lastName}`,
        monthlyLimit: 0
      },
      monthlyLimit: 0,
      currentDebt: 0,
      monthlyDeduction: 0,
      availableCredit: 0,
      activeInstallments: []
    }
  }
  
  const activeInstallments = await db.installment.findMany({
    where: {
      personnelId,
      status: { in: ['PENDING', 'ACTIVE'] }
    },
    select: {
      id: true,
      invoiceNumber: true,
      installmentValue: true,
      monthAmount: true,
      currentMonth: true,
      installmentCount: true,
      supplier: {
        select: { name: true }
      }
    },
    orderBy: { createdAt: 'desc' }
  })
  
  const monthlyDeduction = activeInstallments
    .filter(inst => inst.currentMonth <= inst.installmentCount)
    .reduce((sum, inst) => {
      const payment = getCurrentMonthPayment(Number(inst.installmentValue), Number(inst.monthAmount), inst.currentMonth)
      return sum + payment
    }, 0)
  
  const monthlyLimit = Number(latestCredit.monthlyLimit)
  const currentDebt = Number(latestCredit.currentDebt)
  const availableCredit = monthlyLimit - currentDebt - monthlyDeduction
  
  return {
    personnel: {
      name: `${personnel.firstName} ${personnel.lastName}`,
      monthlyLimit
    },
    monthlyLimit,
    currentDebt,
    monthlyDeduction,
    availableCredit: Math.max(0, availableCredit),
    remainingInstallments: latestCredit.remainingInst,
    activeInstallments: activeInstallments
      .filter(inst => inst.currentMonth <= inst.installmentCount)
      .map(inst => ({
        id: inst.id,
        invoiceNumber: inst.invoiceNumber,
        supplierName: inst.supplier.name,
        installmentValue: Number(inst.installmentValue),
        progress: `${inst.currentMonth}/${inst.installmentCount}`,
        remainingMonths: inst.installmentCount - inst.currentMonth + 1
      }))
  }
}

export type PurchaseCreditCheckResult =
  | { ok: true; availableCredit: number; firstMonthPayment: number }
  | {
      ok: false
      code: 'NO_CREDIT' | 'INSUFFICIENT'
      message: string
      availableCredit: number
      firstMonthPayment: number
    }

/**
 * بررسی امکان ثبت قسط خرید اعتباری (کنترل اصلی در مرحله تکمیل / بارگزاری فاکتور)
 */
export async function checkPurchaseInstallmentCredit(
  personnelId: string,
  installmentValue: number,
  monthAmount: number,
): Promise<PurchaseCreditCheckResult> {
  const firstMonthPayment = getCurrentMonthPayment(installmentValue, monthAmount, 1)

  const latestCredit = await db.creditRequest.findFirst({
    where: { personnelId, status: 'APPROVED' },
    orderBy: { approvedAt: 'desc' },
    select: { monthlyLimit: true },
  })

  if (!latestCredit || Number(latestCredit.monthlyLimit) <= 0) {
    return {
      ok: false,
      code: 'NO_CREDIT',
      message: 'پرسنل فاقد اعتبار ماهیانه تأییدشده است. ثبت قسط امکان‌پذیر نیست.',
      availableCredit: 0,
      firstMonthPayment,
    }
  }

  let availableCredit: number
  try {
    availableCredit = await getAvailableCredit(personnelId)
  } catch {
    return {
      ok: false,
      code: 'NO_CREDIT',
      message: 'اعتباری برای این پرسنل تخصیص داده نشده است.',
      availableCredit: 0,
      firstMonthPayment,
    }
  }

  if (availableCredit <= 0) {
    return {
      ok: false,
      code: 'INSUFFICIENT',
      message: 'اعتبار باقیمانده پرسنل کافی نیست. ثبت قسط امکان‌پذیر نیست.',
      availableCredit,
      firstMonthPayment,
    }
  }

  if (firstMonthPayment > availableCredit) {
    return {
      ok: false,
      code: 'INSUFFICIENT',
      message: `اعتبار باقیمانده پرسنل (${availableCredit.toLocaleString('fa-IR')} ریال) برای ثبت این قسط کافی نیست. مبلغ قابل کسر ماه اول: ${firstMonthPayment.toLocaleString('fa-IR')} ریال`,
      availableCredit,
      firstMonthPayment,
    }
  }

  return { ok: true, availableCredit, firstMonthPayment }
}
