import { NotificationPriority, NotificationType, Role } from '@prisma/client'
import { db } from '@/lib/db'
import { getSettingsMap } from '@/lib/settings/get-settings'

function toPersianDigits(value: string) {
  return value.replace(/\d/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)] ?? digit)
}

function getTodayJalaliString() {
  const formatter = new Intl.DateTimeFormat('en-US-u-ca-persian', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })

  const parts = formatter.formatToParts(new Date())
  const year = parts.find((part) => part.type === 'year')?.value ?? ''
  const month = parts.find((part) => part.type === 'month')?.value ?? ''
  const day = parts.find((part) => part.type === 'day')?.value ?? ''
  return `${year}/${month}/${day}`
}

async function ensureNotification(data: {
  userId: string
  type: NotificationType
  title: string
  message: string
  priority: NotificationPriority
  link?: string
}) {
  const existing = await db.notification.findFirst({
    where: {
      userId: data.userId,
      type: data.type,
      isRead: false,
      link: data.link ?? null,
    },
  })

  if (existing) return existing

  return db.notification.create({
    data,
  })
}

export async function generateNotifications(userId: string) {
  const settings = await getSettingsMap()
  if (settings['notification.autoGenerate'] === 'false') return

  const currentUser = await db.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, organizationId: true },
  })

  if (!currentUser) return

  const orgFilter =
    currentUser.role !== Role.SUPER_ADMIN && currentUser.organizationId
      ? { organizationId: currentUser.organizationId }
      : {}

  const todayJalali = getTodayJalaliString()
  const expiryDays = Number(settings['notification.contractExpiryDays'] ?? '30')
  const expiryDate = new Date(Date.now() + expiryDays * 24 * 60 * 60 * 1000)

  const [
    overdueInstallments,
    dueTodayInstallments,
    expiringContracts,
    overBudgetPromotions,
  ] = await Promise.all([
    db.installmentItem.aggregate({
      where: {
        status: 'OVERDUE',
        credit: orgFilter,
      },
      _count: true,
      _sum: { amount: true },
    }),
    db.installmentItem.aggregate({
      where: {
        dueDate: todayJalali,
        credit: orgFilter,
        status: { in: ['PENDING', 'OVERDUE'] },
      },
      _count: true,
    }),
    db.contract.count({
      where: {
        ...orgFilter,
        status: 'ACTIVE',
        endDate: { gte: new Date(), lte: expiryDate },
      },
    }),
    db.promotion.findMany({
      where: {
        status: { in: ['ACTIVE', 'PAUSED'] },
      },
      select: { budget: true, spentAmount: true },
    }),
  ])

  const realOverBudgetCount = overBudgetPromotions.filter(
    (item) => Number(item.spentAmount) >= Number(item.budget)
  ).length

  if (overdueInstallments._count > 0) {
    await ensureNotification({
      userId,
      type: NotificationType.INSTALLMENT_OVERDUE,
      title: 'اقساط معوق',
      message: `${toPersianDigits(String(overdueInstallments._count))} قسط معوق به مبلغ ${toPersianDigits(String(Number(overdueInstallments._sum.amount ?? 0).toLocaleString('en-US')))} ریال نیاز به پیگیری دارد`,
      priority: NotificationPriority.URGENT,
      link: '/dashboard/installments/overdue',
    })
  }

  if (dueTodayInstallments._count > 0) {
    await ensureNotification({
      userId,
      type: NotificationType.INSTALLMENT_DUE,
      title: 'سررسید اقساط امروز',
      message: `امروز ${toPersianDigits(String(dueTodayInstallments._count))} قسط سررسید دارد`,
      priority: NotificationPriority.HIGH,
      link: '/dashboard/installments',
    })
  }

  if (expiringContracts > 0) {
    await ensureNotification({
      userId,
      type: NotificationType.CONTRACT_EXPIRING,
      title: 'قراردادهای در حال انقضا',
      message: `${toPersianDigits(String(expiringContracts))} قرارداد در ${toPersianDigits(String(expiryDays))} روز آینده منقضی می‌شود`,
      priority: NotificationPriority.HIGH,
      link: '/dashboard/contracts',
    })
  }

  if (realOverBudgetCount > 0) {
    await ensureNotification({
      userId,
      type: NotificationType.BUDGET_WARNING,
      title: 'هشدار بودجه تبلیغات',
      message: `${toPersianDigits(String(realOverBudgetCount))} تبلیغ به سقف بودجه رسیده است`,
      priority: NotificationPriority.HIGH,
      link: '/dashboard/promotions',
    })
  }
}
