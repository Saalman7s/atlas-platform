// Source: pattern from ~/projects/shaback/frontend/app/(protected)/workspace/billing/basic/components/invoicing.tsx
'use client'

import { Badge } from '@atlas/ui'
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@atlas/ui'
import { toJalaliDateTime } from '@atlas/persian-date'
import { formatNumber } from '@/lib/utils/format'

interface Purchase {
  id: string
  quantity: number
  totalAmount: string
  status: string
  paymentMethod: string
  paidAt: string | null
  createdAt: string
}

const statusLabels: Record<string, string> = {
  PENDING: 'در انتظار پرداخت',
  PAID: 'پرداخت‌شده',
  FAILED: 'ناموفق',
  CANCELLED: 'لغوشده',
}

const statusVariants: Record<string, 'success' | 'warning' | 'destructive' | 'secondary'> = {
  PENDING: 'warning',
  PAID: 'success',
  FAILED: 'destructive',
  CANCELLED: 'secondary',
}

const paymentMethodLabels: Record<string, string> = {
  ZIBAL: 'درگاه زیبال',
  MANUAL_ADMIN: 'تخصیص دستی مدیر',
}

export function SharePurchaseHistory({ purchases }: { purchases: Purchase[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>تاریخچه خرید سهام</CardTitle>
      </CardHeader>
      <CardContent className="kt-scrollable-x-auto p-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-accent/60">
              <TableHead className="min-w-24 h-10">تعداد سهم</TableHead>
              <TableHead className="min-w-32 h-10">مبلغ (ریال)</TableHead>
              <TableHead className="min-w-32 h-10">روش پرداخت</TableHead>
              <TableHead className="min-w-24 text-end h-10">وضعیت</TableHead>
              <TableHead className="min-w-32 text-end h-10">تاریخ</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {purchases.map((p) => (
              <TableRow key={p.id}>
                <TableCell className="text-sm text-foreground font-normal">{p.quantity.toLocaleString('fa-IR')} سهم</TableCell>
                <TableCell className="text-sm text-foreground font-normal" dir="ltr">{formatNumber(Number(p.totalAmount))}</TableCell>
                <TableCell className="text-sm text-secondary-foreground font-normal">
                  {paymentMethodLabels[p.paymentMethod] ?? p.paymentMethod}
                </TableCell>
                <TableCell className="lg:text-end">
                  <Badge variant={statusVariants[p.status] ?? 'secondary'} appearance="light">
                    {statusLabels[p.status] ?? p.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm text-secondary-foreground font-normal lg:text-end">
                  {toJalaliDateTime(p.createdAt)}
                </TableCell>
              </TableRow>
            ))}
            {purchases.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-sm text-secondary-foreground py-8">
                  هنوز خریدی ثبت نشده است
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
