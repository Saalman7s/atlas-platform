import { Role } from '@prisma/client'
import { db } from '@/lib/db'
import { generateNotifications } from '@/lib/notifications/generate'

function getMonthRange(date = new Date()) {
  const start = new Date(date.getFullYear(), date.getMonth(), 1)
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999)
  return { start, end }
}

function getPreviousMonthRange(date = new Date()) {
  const start = new Date(date.getFullYear(), date.getMonth() - 1, 1)
  const end = new Date(date.getFullYear(), date.getMonth(), 0, 23, 59, 59, 999)
  return { start, end }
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

function calculateChange(current: number, previous: number) {
  if (previous <= 0) return null
  return Math.round(((current - previous) / previous) * 100)
}

export async function getDashboardData(user: {
  id: string
  name: string
  role: Role
  organizationId?: string | null
  lastLoginAt?: Date | null
}) {
  await generateNotifications(user.id)

  const orgFilter =
    user.role !== Role.SUPER_ADMIN && user.organizationId
      ? { organizationId: user.organizationId }
      : {}

  const { start: currentMonthStart, end: currentMonthEnd } = getMonthRange()
  const { start: previousMonthStart, end: previousMonthEnd } = getPreviousMonthRange()
  const todayJalali = getTodayJalaliString()
  const nextThirtyDays = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)

  const [
    totalCredits,
    activeCredits,
    activeContracts,
    activePersonnel,
    paidInstallments,
    overdueInstallments,
    pendingExpenses,
    overBudgetPromotions,
    recentCredits,
    recentExpenses,
    todayInstallments,
    currentMonthIncome,
    currentMonthExpenses,
    prevCredits,
    prevActiveCredits,
    prevPaidInstallments,
    prevActiveContracts,
    prevActivePersonnel,
    expiringContracts,
  ] = await Promise.all([
    db.credit.count({ where: orgFilter }),
    db.credit.count({ where: { ...orgFilter, status: 'ACTIVE' } }),
    db.contract.count({ where: { ...orgFilter, status: 'ACTIVE' } }),
    db.personnel.count({ where: { ...orgFilter, status: 'ACTIVE' } }),
    db.installmentItem.aggregate({
      where: { status: 'PAID', credit: orgFilter },
      _sum: { amount: true },
    }),
    db.installmentItem.aggregate({
      where: { status: 'OVERDUE', credit: orgFilter },
      _sum: { amount: true },
      _count: true,
    }),
    db.expense.count({ where: { status: 'PENDING' } }),
    db.promotion.findMany({
      where: { status: { in: ['ACTIVE', 'PAUSED'] } },
      select: { id: true, title: true, budget: true, spentAmount: true },
    }),
    db.credit.findMany({
      where: orgFilter,
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: {
        id: true,
        totalAmount: true,
        createdAt: true,
        status: true,
        supplier: { select: { name: true } },
      },
    }),
    db.expense.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: { id: true, title: true, amount: true, category: true, status: true, createdAt: true },
    }),
    db.installmentItem.findMany({
      where: {
        dueDate: todayJalali,
        credit: orgFilter,
      },
      take: 5,
      orderBy: { installmentNumber: 'asc' },
      select: {
        id: true,
        amount: true,
        status: true,
        credit: {
          select: {
            personnel: { select: { firstName: true, lastName: true } },
            supplier: { select: { name: true } },
          },
        },
      },
    }),
    db.installmentItem.aggregate({
      where: { status: 'PAID', paidDate: { gte: currentMonthStart, lte: currentMonthEnd }, credit: orgFilter },
      _sum: { amount: true },
    }),
    db.expense.aggregate({
      where: { status: { in: ['APPROVED', 'PAID'] }, expenseDate: { gte: currentMonthStart, lte: currentMonthEnd } },
      _sum: { amount: true },
    }),
    db.credit.count({ where: { ...orgFilter, createdAt: { gte: previousMonthStart, lte: previousMonthEnd } } }),
    db.credit.count({ where: { ...orgFilter, status: 'ACTIVE', createdAt: { gte: previousMonthStart, lte: previousMonthEnd } } }),
    db.installmentItem.aggregate({
      where: { status: 'PAID', paidDate: { gte: previousMonthStart, lte: previousMonthEnd }, credit: orgFilter },
      _sum: { amount: true },
    }),
    db.contract.count({ where: { ...orgFilter, status: 'ACTIVE', createdAt: { gte: previousMonthStart, lte: previousMonthEnd } } }),
    db.personnel.count({ where: { ...orgFilter, status: 'ACTIVE', createdAt: { gte: previousMonthStart, lte: previousMonthEnd } } }),
    db.contract.count({ where: { ...orgFilter, status: 'ACTIVE', endDate: { gte: new Date(), lte: nextThirtyDays } } }),
  ])

  const paidInstallmentAmount = Number(paidInstallments._sum.amount ?? 0)
  const overdueAmount = Number(overdueInstallments._sum.amount ?? 0)
  const currentMonthIncomeAmount = Number(currentMonthIncome._sum.amount ?? 0)
  const currentMonthExpensesAmount = Number(currentMonthExpenses._sum.amount ?? 0)
  const prevPaidInstallmentAmount = Number(prevPaidInstallments._sum.amount ?? 0)

  const overBudgetCount = overBudgetPromotions.filter(
    (item) => Number(item.spentAmount) >= Number(item.budget)
  ).length

  return {
    user: {
      name: user.name,
      lastLogin: user.lastLoginAt?.toISOString() ?? null,
      role: user.role,
    },
    kpis: {
      totalCredits,
      activeCredits,
      paidInstallments: paidInstallmentAmount,
      overdueInstallments: {
        count: overdueInstallments._count,
        amount: overdueAmount,
      },
      activeContracts,
      activePersonnel,
      changes: {
        totalCredits: calculateChange(totalCredits, prevCredits),
        activeCredits: calculateChange(activeCredits, prevActiveCredits),
        paidInstallments: calculateChange(paidInstallmentAmount, prevPaidInstallmentAmount),
        activeContracts: calculateChange(activeContracts, prevActiveContracts),
        activePersonnel: calculateChange(activePersonnel, prevActivePersonnel),
      },
    },
    recentCredits: recentCredits.map((item, index) => ({
      row: index + 1,
      id: item.id,
      shop: item.supplier?.name ?? '—',
      amount: Number(item.totalAmount),
      date: item.createdAt.toISOString(),
      status: item.status,
    })),
    recentExpenses: recentExpenses.map((item, index) => ({
      row: index + 1,
      id: item.id,
      title: item.title,
      amount: Number(item.amount),
      category: item.category,
      status: item.status,
      createdAt: item.createdAt.toISOString(),
    })),
    todayInstallments: todayInstallments.map((item) => ({
      id: item.id,
      personnelName: `${item.credit.personnel.firstName} ${item.credit.personnel.lastName}`,
      shop: item.credit.supplier?.name ?? '—',
      amount: Number(item.amount),
      status: item.status,
    })),
    alerts: {
      overdueInstallments: {
        count: overdueInstallments._count,
        amount: overdueAmount,
      },
      expiringContracts,
      overBudgetPromotions: overBudgetCount,
      pendingExpenses,
    },
    currentMonth: {
      installmentIncome: currentMonthIncomeAmount,
      expenses: currentMonthExpensesAmount,
      netProfitLoss: currentMonthIncomeAmount - currentMonthExpensesAmount,
    },
  }
}
