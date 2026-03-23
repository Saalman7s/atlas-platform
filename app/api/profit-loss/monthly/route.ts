import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

  // Last 12 months
  const months: Array<{ label: string; start: Date; end: Date }> = []
  const now = new Date()
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59)
    months.push({
      label: `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}`,
      start: d,
      end,
    })
  }

  const trend = await Promise.all(
    months.map(async ({ label, start, end }) => {
      const [installIncome, expenses, promoSpent] = await Promise.all([
        db.installmentItem.aggregate({
          where: { status: 'PAID', paidDate: { gte: start, lte: end } },
          _sum: { amount: true },
        }),
        db.expense.aggregate({
          where: { status: { in: ['APPROVED', 'PAID'] }, expenseDate: { gte: start, lte: end } },
          _sum: { amount: true },
        }),
        db.expense.aggregate({
          where: { status: { in: ['APPROVED', 'PAID'] }, category: 'ADVERTISING', expenseDate: { gte: start, lte: end } },
          _sum: { amount: true },
        }),
      ])

      const income = Number(installIncome._sum.amount ?? 0)
      const exp = Number(expenses._sum.amount ?? 0)
      const promo = Number(promoSpent._sum.amount ?? 0)

      return {
        month: label,
        installmentIncome: income,
        expenses: exp,
        promotionCost: promo,
        netProfitLoss: income - exp,
      }
    })
  )

  return NextResponse.json({ success: true, data: trend })
}
