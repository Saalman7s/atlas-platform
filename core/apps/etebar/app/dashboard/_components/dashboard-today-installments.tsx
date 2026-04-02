import Link from 'next/link'
import { Card, CardHeader, CardHeading, CardTitle, CardToolbar, CardTable } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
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
    <Card>
      <CardHeader>
        <CardHeading><CardTitle>اقساط سررسید امروز</CardTitle></CardHeading>
        <CardToolbar>
          <Link href="/dashboard/installments">
            <Button variant="ghost" size="sm">مشاهده همه</Button>
          </Link>
        </CardToolbar>
      </CardHeader>
      {items.length === 0 ? (
        <div className="px-5 py-10 text-sm text-center text-muted-foreground">اقساطی برای امروز وجود ندارد ✅</div>
      ) : (
        <CardTable>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th className="px-4 py-3 text-start font-medium text-muted-foreground text-xs">نام پرسنل</th>
                <th className="px-4 py-3 text-start font-medium text-muted-foreground text-xs">فروشگاه</th>
                <th className="px-4 py-3 text-start font-medium text-muted-foreground text-xs">مبلغ</th>
                <th className="px-4 py-3 text-start font-medium text-muted-foreground text-xs">وضعیت</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3">{item.personnelName}</td>
                  <td className="px-4 py-3 text-muted-foreground">{item.shop}</td>
                  <td className="px-4 py-3 font-mono">{formatNumber(item.amount)}</td>
                  <td className="px-4 py-3"><Badge variant="outline">{labels[item.status] ?? item.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardTable>
      )}
    </Card>
  )
}
