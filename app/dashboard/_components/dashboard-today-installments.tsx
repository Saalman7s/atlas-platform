import Link from 'next/link'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatNumber } from '@/lib/utils/format'

const labels: Record<string, string> = {
  PENDING: 'در انتظار',
  PAID: 'پرداخت‌شده',
  PARTIAL: 'بخشی پرداخت شده',
  OVERDUE: 'معوق',
  CANCELLED: 'لغو شده',
}

export function DashboardTodayInstallments({
  items,
}: {
  items: Array<{ id: string; personnelName: string; shop: string; amount: number; status: string }>
}) {
  return (
    <Card className="p-0 overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-border">
        <h3 className="font-semibold">اقساط سررسید امروز</h3>
        <Link href="/dashboard/installments" className="text-sm text-primary hover:underline">مشاهده همه</Link>
      </div>
      {items.length === 0 ? (
        <div className="px-5 py-10 text-sm text-center text-muted-foreground">اقساطی برای امروز وجود ندارد ✅</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="px-4 py-3 text-start">نام پرسنل</th>
                <th className="px-4 py-3 text-start">فروشگاه</th>
                <th className="px-4 py-3 text-start">مبلغ</th>
                <th className="px-4 py-3 text-start">وضعیت</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3">{item.personnelName}</td>
                  <td className="px-4 py-3">{item.shop}</td>
                  <td className="px-4 py-3 font-mono">{formatNumber(item.amount)}</td>
                  <td className="px-4 py-3"><Badge variant="outline">{labels[item.status] ?? item.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}
