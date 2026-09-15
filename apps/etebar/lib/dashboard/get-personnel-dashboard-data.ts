import { RiBankLine, RiFacebookCircleLine, RiStore2Line } from '@remixicon/react'
import { db } from '@/lib/db'
import { getCreditSummary } from '@/lib/utils/credit-calc'
import { SHARE_UNIT_PRICE_RIAL } from '@/lib/utils/shares'
import { getIdentityProblems, type IdentityProblemsPersonnel } from '@/lib/identity/identity-problems'
import { getLastCheckOutcomes } from '@/lib/identity/last-check-outcomes'
import type { IHighlightsItems, IHighlightsRows } from '@/app/dashboard/overview/_components/highlights'

const creditStatusLabel: Record<string, { label: string; variant: 'success' | 'destructive' | 'warning' | 'secondary' }> = {
  PENDING: { label: 'در انتظار', variant: 'warning' },
  FINANCIAL_REVIEW: { label: 'بررسی مالی', variant: 'secondary' },
  APPROVED: { label: 'تأیید شده', variant: 'success' },
  REJECTED: { label: 'رد شده', variant: 'destructive' },
  CANCELLED: { label: 'لغو شده', variant: 'secondary' },
}

/**
 * دیتای صفحه‌ی داشبورد برای یک پرسنل (یا مدیری که در «پنل شخصی» است) —
 * همون شکل داده‌ای که getDashboardData برای مدیر می‌ساخت، فقط scoped به
 * خودِ این پرسنل به‌جای کل سازمان. UI صفحه (page.tsx) بین این دو سوییچ
 * می‌کنه بدون تغییر در layout/کامپوننت‌ها.
 */
export async function getPersonnelDashboardData(
  personnel: { id: string; firstName: string; lastName: string; organizationId: string } & IdentityProblemsPersonnel,
) {
  const now = new Date()
  const personnelId = personnel.id

  const [
    creditSummary,
    purchaseRequestsCount,
    installmentsAgg,
    overdueCount,
    expiringIntroductionsCount,
    pendingInstallmentsCount,
    share,
    recentCredits,
  ] = await Promise.all([
    getCreditSummary(personnelId),
    db.purchaseRequest.count({ where: { personnelId } }),
    db.installment.aggregate({ where: { personnelId }, _sum: { remainingAmount: true }, _count: true }),
    db.installment.count({ where: { personnelId, status: 'OVERDUE' } }),
    db.introduction.count({ where: { personnelId, status: 'ACTIVE', expiryDate: { lte: new Date(now.getTime() + 14 * 86400000) } } }),
    db.installment.count({ where: { personnelId, status: 'PENDING' } }),
    db.share.findUnique({ where: { personnelId }, include: { purchases: { select: { id: true }, take: 1 } } }),
    db.creditRequest.findMany({ where: { personnelId }, orderBy: { createdAt: 'desc' }, take: 5 }),
  ])

  // نمودار ۱۲ ماهه: «خرید» = مجموع فاکتورهای صادرشده آن ماه، «پرداخت» = مجموع دریافتی‌های ثبت‌شده (Revenue) آن ماه
  const monthsData = await Promise.all(
    Array.from({ length: 12 }, async (_, i) => {
      const monthDate = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1)
      const nextMonth = new Date(now.getFullYear(), now.getMonth() - 11 + i + 1, 1)

      const [purchases, payments] = await Promise.all([
        db.installment.aggregate({ where: { personnelId, invoiceDate: { gte: monthDate, lt: nextMonth } }, _sum: { totalAmount: true } }),
        db.revenue.aggregate({ where: { installment: { personnelId }, recordedAt: { gte: monthDate, lt: nextMonth } }, _sum: { amount: true } }),
      ])

      return {
        income: Number(payments._sum.amount ?? 0),
        expenses: Number(purchases._sum.totalAmount ?? 0),
      }
    }),
  )

  const channelStatsItems = [
    { info: String(creditSummary.monthlyLimit ? Math.round(creditSummary.monthlyLimit / 1_000_000) : 0), desc: 'اعتبار ماهانه', path: '/dashboard/credits' },
    { info: String(purchaseRequestsCount), desc: 'خریدهای اعتباری', path: '/dashboard/purchase-requests' },
    { info: String(installmentsAgg._count), desc: 'اقساط من', path: '/dashboard/installments' },
    { info: String(share?.quantity ?? 0), desc: 'تعداد سهام', path: '/dashboard/my-shares' },
  ]

  const monthIncome = creditSummary.monthlyLimit
  const monthExpenseTotal = creditSummary.currentDebt
  const monthNet = creditSummary.availableCredit

  const highlightsRows: IHighlightsRows = [
    { icon: RiStore2Line, text: 'اقساط معوق', total: overdueCount, href: '/dashboard/installments/overdue' },
    { icon: RiBankLine, text: 'معرفی‌نامه‌های در حال انقضا', total: expiringIntroductionsCount, href: '/dashboard/introductions' },
    { icon: RiFacebookCircleLine, text: 'اقساط در انتظار', total: pendingInstallmentsCount, href: '/dashboard/installments' },
  ]

  const highlightsItems: IHighlightsItems = [
    { badgeColor: 'bg-destructive', label: 'اقساط معوق' },
    { badgeColor: 'bg-amber-500', label: 'معرفی‌نامه‌ها' },
    { badgeColor: 'bg-primary', label: 'اقساط در انتظار' },
  ]

  const teamsData = recentCredits.map((c) => {
    const st = creditStatusLabel[c.status] || { label: c.status, variant: 'secondary' as const }
    return { id: c.id, name: `${personnel.firstName} ${personnel.lastName}`, amount: Number(c.monthlyLimit), status: st.label, statusVariant: st.variant, date: c.createdAt }
  })

  // SHAREHOLDER_REGISTER.md §۵.۲: بنر مشکلات پروفایل/احراز روی داشبورد شخصی — «برای هر سهامدار
  // (Share.quantity>0) و هر خریدار»، حتی کسی که هنوز خریدی تأییدنشده دارد و موجودی صفر است
  const hasShareInvolvement = (share?.quantity ?? 0) > 0 || (share?.purchases.length ?? 0) > 0
  const identityProblems = hasShareInvolvement
    ? getIdentityProblems({ ...personnel, ...(await getLastCheckOutcomes(personnelId)) })
    : []

  return {
    channelStatsItems,
    monthIncome,
    monthExpenseTotal,
    monthNet,
    highlightsRows,
    highlightsItems,
    monthsData,
    teamsData,
    installmentsCount: installmentsAgg._count,
    remainingAmount: Number(installmentsAgg._sum.remainingAmount ?? 0),
    shareValue: (share?.quantity ?? 0) * SHARE_UNIT_PRICE_RIAL,
    isShareholder: (share?.quantity ?? 0) > 0,
    identityProblems,
  }
}
