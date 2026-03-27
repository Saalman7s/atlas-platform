import Link from 'next/link'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { expenseCategoryLabels, expenseStatusLabels } from '@/lib/constants/expense'
import { formatNumber } from '@/lib/utils/format'

export function DashboardRecentExpenses({
  items,
}: {
  items: Array<{ row: number; id: string; title: string; amount: number; category: string; status: string }>
}) {
  return (
    <Card className="p-0 overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-border">
        <h3 className="font-semibold">آخرین هزینه‌ها</h3>
        <Link href="/dashboard/expenses" className="text-sm text-primary hover:underline">مشاهده همه</Link>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className="px-4 py-3 text-start">ردیف</th>
              <th className="px-4 py-3 text-start">عنوان</th>
              <th className="px-4 py-3 text-start">مبلغ</th>
              <th className="px-4 py-3 text-start">دسته‌بندی</th>
              <th className="px-4 py-3 text-start">وضعیت</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {items.map((item) => (
              <tr key={item.id}>
                <td className="px-4 py-3">{formatNumber(item.row)}</td>
                <td className="px-4 py-3">{item.title}</td>
                <td className="px-4 py-3 font-mono">{formatNumber(item.amount)}</td>
                <td className="px-4 py-3"><Badge variant="outline">{expenseCategoryLabels[item.category] ?? item.category}</Badge></td>
                <td className="px-4 py-3"><Badge variant="outline">{expenseStatusLabels[item.status] ?? item.status}</Badge></td>
              </tr>
            ))}
            {items.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">داده‌ای موجود نیست</td></tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
