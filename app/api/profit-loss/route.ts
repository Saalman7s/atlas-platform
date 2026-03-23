import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

  const [
    installmentIncome,
    totalExpenses,
    totalPromotionBudget,
    expenseByCategory,
    promotionByChannel,
    overdueInstallments,
    expiringContracts,
    overBudgetPromotions,
  ] = await Promise.all([
    // کل درآمد اقساط پرداخت‌شده
    db.installmentItem.aggregate({ where: { status: 'PAID' }, _sum: { amount: true } }),
    // کل هزینه‌ها (تأیید‌شده + پرداخت‌شده)
    db.expense.aggregate({ where: { status: { in: ['APPROVED', 'PAID'] } }, _sum: { amount: true } }),
    // بودجه تبلیغات
    db.promotion.aggregate({ _sum: { budget: true } }),
    // هزینه به تفکیک دسته‌بندی
    db.expense.groupBy({ by: ['category'], where: { status: { in: ['APPROVED', 'PAID'] } }, _sum: { amount: true }, _count: true }),
    // تبلیغات به تفکیک کانال
    db.promotion.groupBy({ by: ['channel'], _sum: { budget: true, spentAmount: true }, _count: true }),
    // اقساط معوق
    db.installmentItem.aggregate({ where: { status: 'OVERDUE' }, _sum: { amount: true }, _count: true }),
    // قراردادهای در حال انقضا (۳۰ روز آینده)
    db.contract.findMany({
      where: {
        status: 'ACTIVE',
        endDate: { lte: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), gte: new Date() },
      },
      select: { id: true, title: true, contractNumber: true, endDate: true, supplier: { select: { name: true } } },
    }),
    // تبلیغات با بودجه تمام‌شده
    db.promotion.findMany({
      where: { status: 'ACTIVE' },
      select: { id: true, title: true, code: true, budget: true, spentAmount: true },
    }),
  ])

  const totalInstallmentIncome = Number(installmentIncome._sum.amount ?? 0)
  const totalExp = Number(totalExpenses._sum.amount ?? 0)
  const totalBudget = Number(totalPromotionBudget._sum.budget ?? 0)
  const netProfitLoss = totalInstallmentIncome - totalExp - totalBudget

  const totalExpensesCount = await db.expense.count()

  const expByCat = expenseByCategory.map((e) => ({
    category: e.category,
    count: e._count,
    totalAmount: Number(e._sum.amount ?? 0),
    percentage: totalExp > 0 ? Math.round((Number(e._sum.amount ?? 0) / totalExp) * 100) : 0,
  }))

  const promByChannel = promotionByChannel.map((p) => ({
    channel: p.channel,
    count: p._count,
    budget: Number(p._sum.budget ?? 0),
    spent: Number(p._sum.spentAmount ?? 0),
  }))

  const overduePromos = overBudgetPromotions.filter((p) => Number(p.spentAmount) >= Number(p.budget))

  return NextResponse.json({
    success: true,
    data: {
      summary: {
        totalInstallmentIncome,
        totalExpenses: totalExp,
        totalPromotionBudget: totalBudget,
        netProfitLoss,
      },
      expenseByCategory: expByCat,
      promotionByChannel: promByChannel,
      metrics: {
        expenseCount: totalExpensesCount,
        overdueInstallmentCount: overdueInstallments._count,
        overdueInstallmentAmount: Number(overdueInstallments._sum.amount ?? 0),
      },
      alerts: {
        overdueInstallments: {
          count: overdueInstallments._count,
          amount: Number(overdueInstallments._sum.amount ?? 0),
        },
        expiringContracts: expiringContracts.map((c) => ({
          ...c,
          endDate: c.endDate.toISOString(),
        })),
        overBudgetPromotions: overduePromos.map((p) => ({
          ...p,
          budget: p.budget.toString(),
          spentAmount: p.spentAmount.toString(),
        })),
      },
    },
  })
}
