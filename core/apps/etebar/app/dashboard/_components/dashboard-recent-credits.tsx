import Link from 'next/link'
import { Card, CardHeader, CardHeading, CardTitle, CardToolbar, CardTable } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatNumber, formatDate } from '@/lib/utils/format'

const statusBadge: Record<string, { label: string; variant: 'success' | 'warning' | 'destructive' | 'secondary' | 'outline' }> = {
  PENDING: { label: 'در انتظار', variant: 'warning' },
  APPROVED: { label: 'تایید شده', variant: 'success' },
  ACTIVE: { label: 'فعال', variant: 'success' },
  COMPLETED: { label: 'تکمیل‌شده', variant: 'secondary' },
  REJECTED: { label: 'رد شده', variant: 'destructive' },
  CANCELLED: { label: 'لغو شده', variant: 'secondary' },
  EXPIRED: { label: 'منقضی', variant: 'outline' },
}

export function DashboardRecentCredits({
  items,
}: {
  items: Array<{ row: number; id: string; shop: string; amount: number; date: string; status: string }>
}) {
  return (
    <Card>
      <CardHeader>
        <CardHeading>
          <CardTitle>آخرین اعتبارات</CardTitle>
        </CardHeading>
        <CardToolbar>
          <Link href="/dashboard/credits">
            <Button variant="ghost" size="sm">مشاهده همه</Button>
          </Link>
        </CardToolbar>
      </CardHeader>
      <CardTable>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/30">
              <th className="px-4 py-3 text-start font-medium text-muted-foreground text-xs">فروشگاه</th>
              <th className="px-4 py-3 text-start font-medium text-muted-foreground text-xs">مبلغ (ریال)</th>
              <th className="px-4 py-3 text-start font-medium text-muted-foreground text-xs">تاریخ</th>
              <th className="px-4 py-3 text-start font-medium text-muted-foreground text-xs">وضعیت</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {items.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-sm text-muted-foreground">داده‌ای موجود نیست</td>
              </tr>
            ) : items.map((item) => {
              const s = statusBadge[item.status] ?? { label: item.status, variant: 'outline' as const }
              return (
                <tr key={item.id} className="hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-3">
                    <Link href={`/dashboard/credits/${item.id}`} className="font-medium hover:text-primary">{item.shop}</Link>
                  </td>
                  <td className="px-4 py-3 font-mono">{formatNumber(item.amount)}</td>
                  <td className="px-4 py-3 text-muted-foreground text-xs">{formatDate(item.date)}</td>
                  <td className="px-4 py-3">
                    <Badge variant={s.variant} appearance="light" size="sm">{s.label}</Badge>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </CardTable>
    </Card>
  )
}
