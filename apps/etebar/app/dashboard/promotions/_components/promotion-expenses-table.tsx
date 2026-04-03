'use client'

import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { expenseStatusLabels, expenseStatusVariants, expenseCategoryLabels } from '@/lib/constants/expense'
import { formatNumber } from '@/lib/utils/format'

interface ExpenseItem {
  id: string
  title: string
  amount: string
  category: string
  status: string
  expenseDate: string
}

export function PromotionExpensesTable({ expenses }: { expenses: ExpenseItem[] }) {
  if (!expenses?.length) {
    return (
      <div className="py-8 text-center text-muted-foreground text-sm">
        هیچ هزینه‌ای برای این تبلیغ ثبت نشده است
      </div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-muted/50 border-b border-border">
          <tr>
            <th className="px-4 py-3 text-start font-semibold text-muted-foreground">عنوان</th>
            <th className="px-4 py-3 text-start font-semibold text-muted-foreground">مبلغ (ریال)</th>
            <th className="px-4 py-3 text-start font-semibold text-muted-foreground">دسته‌بندی</th>
            <th className="px-4 py-3 text-start font-semibold text-muted-foreground">تاریخ</th>
            <th className="px-4 py-3 text-start font-semibold text-muted-foreground">وضعیت</th>
            <th className="px-4 py-3 text-start font-semibold text-muted-foreground">عملیات</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {expenses.map((e) => (
            <tr key={e.id} className="hover:bg-muted/30 transition-colors">
              <td className="px-4 py-3 font-medium">{e.title}</td>
              <td className="px-4 py-3 font-mono text-sm">{formatNumber(Number(e.amount))}</td>
              <td className="px-4 py-3"><Badge variant="outline">{expenseCategoryLabels[e.category] ?? e.category}</Badge></td>
              <td className="px-4 py-3 text-muted-foreground">{new Date(e.expenseDate).toLocaleDateString('fa-IR')}</td>
              <td className="px-4 py-3"><Badge variant={expenseStatusVariants[e.status] ?? 'secondary'}>{expenseStatusLabels[e.status] ?? e.status}</Badge></td>
              <td className="px-4 py-3">
                <Link href={`/dashboard/expenses/${e.id}`} className="text-primary text-xs hover:underline">مشاهده</Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
