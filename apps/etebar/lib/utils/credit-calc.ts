import { db } from '@/lib/db'

/**
 * محاسبه اعتبار باقیمانده ماهیانه پرسنل
 * 
 * فرمول: اعتبار باقیمانده = اعتبار کلی - مجموع اقساط ماهیانه فعال
 * 
 * @param personnelId - شناسه پرسنل
 * @returns اعتبار باقیمانده (تومان)
 */
export async function getAvailableCredit(personnelId: string): Promise<number> {
  // 1. دریافت اطلاعات پرسنل
  const personnel = await db.personnel.findUnique({
    where: { id: personnelId },
    select: { monthlyLimit: true }
  })
  
  if (!personnel) {
    throw new Error('پرسنل یافت نشد')
  }
  
  // 2. محاسبه مجموع اقساط ماهیانه فعال
  const activeInstallments = await db.installment.findMany({
    where: {
      personnelId,
      status: { in: ['PENDING', 'ACTIVE'] },
      // فقط اقساطی که هنوز تمام نشده‌اند
      currentMonth: { lte: db.$queryRaw`installment_count` as any }
    },
    select: {
      installmentValue: true,
      currentMonth: true,
      installmentCount: true
    }
  })
  
  const monthlyDeduction = activeInstallments.reduce((sum, inst) => {
    // فقط اگر قسط هنوز تمام نشده
    if (inst.currentMonth <= inst.installmentCount) {
      return sum + Number(inst.installmentValue)
    }
    return sum
  }, 0)
  
  // 3. محاسبه اعتبار باقیمانده
  const availableCredit = Number(personnel.monthlyLimit) - monthlyDeduction
  
  return Math.max(0, availableCredit)
}

/**
 * دریافت خلاصه اعتبار پرسنل شامل اقساط فعال
 */
export async function getCreditSummary(personnelId: string) {
  const personnel = await db.personnel.findUnique({
    where: { id: personnelId },
    select: { 
      monthlyLimit: true,
      firstName: true,
      lastName: true
    }
  })
  
  if (!personnel) {
    throw new Error('پرسنل یافت نشد')
  }
  
  const activeInstallments = await db.installment.findMany({
    where: {
      personnelId,
      status: { in: ['PENDING', 'ACTIVE'] },
      currentMonth: { lte: db.$queryRaw`installment_count` as any }
    },
    select: {
      id: true,
      invoiceNumber: true,
      installmentValue: true,
      currentMonth: true,
      installmentCount: true,
      supplier: {
        select: { name: true }
      }
    },
    orderBy: { createdAt: 'desc' }
  })
  
  const monthlyDeduction = activeInstallments.reduce((sum, inst) => 
    sum + Number(inst.installmentValue), 0
  )
  
  const availableCredit = Number(personnel.monthlyLimit) - monthlyDeduction
  
  return {
    personnel: {
      name: `${personnel.firstName} ${personnel.lastName}`,
      monthlyLimit: Number(personnel.monthlyLimit)
    },
    monthlyLimit: Number(personnel.monthlyLimit),
    monthlyDeduction,
    availableCredit: Math.max(0, availableCredit),
    activeInstallments: activeInstallments.map(inst => ({
      id: inst.id,
      invoiceNumber: inst.invoiceNumber,
      supplierName: inst.supplier.name,
      installmentValue: Number(inst.installmentValue),
      progress: `${inst.currentMonth}/${inst.installmentCount}`,
      remainingMonths: inst.installmentCount - inst.currentMonth + 1
    }))
  }
}
