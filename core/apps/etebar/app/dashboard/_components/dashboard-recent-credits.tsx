import Link from 'next/link'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatNumber, formatDate } from '@/lib/utils/format'

const creditStatusLabels: Record<string, string> = {
  PENDING: 'در انتظار',
  APPROVED: 'تأیید شده',
  ACTIVE: 'فعال',
  COMPLETED: 'تکمیل‌شده',
  REJECTED: 'رد شده',
  CANCELLED: 'لغو شده',
  EXPIRED: 'منقضی',
}

export function DashboardRecentCredits({
  items,
}: {
  items: Array<{ row: number; id: string; shop: string; amount: number; date: string; status: string }>
}) {
  return (
    <Card className="p-0 overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-border">
        <h3 className="font-semibold">آخرین اعتبارات</h3>
        <Link href="/dashboard/credits" className="text-sm text-primary hover:underline">مشاهده همه</Link>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className="px-4 py-3 text-start">ردیف</th>
              <th className="px-4 py-3 text-start">فروشگاه</th>
              <th className="px-4 py-3 text-start">مبلغ</th>
              <th className="px-4 py-3 text-start">تاریخ</th>
              <th className="px-4 py-3 text-start">وضعیت</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {items.map((item) => (
              <tr key={item.id}>
                <td className="px-4 py-3">{formatNumber(item.row)}</td>
                <td className="px-4 py-3">{item.shop}</td>
                <td className="px-4 py-3 font-mono">{formatNumber(item.amount)}</td>
                <td className="px-4 py-3 text-muted-foreground">{formatDate(item.date)}</td>
                <td className="px-4 py-3"><Badge variant="outline">{creditStatusLabels[item.status] ?? item.status}</Badge></td>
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
