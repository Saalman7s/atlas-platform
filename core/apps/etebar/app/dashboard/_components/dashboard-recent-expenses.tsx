import Link from 'next/link'
import { Card, CardHeader, CardHeading, CardTitle, CardToolbar, CardTable } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { expenseCategoryLabels, expenseStatusLabels } from '@/lib/constants/expense'
import { formatNumber } from '@/lib/utils/format'

export function DashboardRecentExpenses({
  items,
}: {
  items: Array<{ row: number; id: string; title: string; amount: number; category: string; status: string }>
}) {
  return (
    <Card>
      <CardHeader>
        <CardHeading><CardTitle>آخرین هزینه‌ها</CardTitle></CardHeading>
        <CardToolbar>
          <Link href="/dashboard/expenses">
            <Button variant="ghost" size="sm">مشاهده همه</Button>
          </Link>
        </CardToolbar>
      </CardHeader>
      <CardTable>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/30">
              <th className="px-4 py-3 text-start font-medium text-muted-foreground text-xs">ردیف</th>
              <th className="px-4 py-3 text-start font-medium text-muted-foreground text-xs">عنوان</th>
              <th className="px-4 py-3 text-start font-medium text-muted-foreground text-xs">مبلغ</th>
              <th className="px-4 py-3 text-start font-medium text-muted-foreground text-xs">دسته‌بندی</th>
              <th className="px-4 py-3 text-start font-medium text-muted-foreground text-xs">وضعیت</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {items.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">داده‌ای موجود نیست</td></tr>
            ) : items.map((item) => (
              <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                <td className="px-4 py-3 text-muted-foreground">{formatNumber(item.row)}</td>
                <td className="px-4 py-3">{item.title}</td>
                <td className="px-4 py-3 font-mono">{formatNumber(item.amount)}</td>
                <td className="px-4 py-3"><Badge variant="outline">{expenseCategoryLabels[item.category] ?? item.category}</Badge></td>
                <td className="px-4 py-3"><Badge variant="outline">{expenseStatusLabels[item.status] ?? item.status}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardTable>
    </Card>
  )
}
