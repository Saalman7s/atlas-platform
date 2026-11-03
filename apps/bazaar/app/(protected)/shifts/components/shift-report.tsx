'use client'

import { Card, KeenIcon } from '@atlas/ui'
import { useMoney } from '@/hooks/use-money'
import { useShiftDetail } from '../hooks/use-shifts'
import type { PaymentMethod } from '../types'

const METHOD_LABEL: Record<PaymentMethod, string> = {
  CASH:          'نقدی',
  CARD_READER:   'کارتخوان',
  CARD_TRANSFER: 'کارت به کارت',
}

interface Props { shiftId: string }

export function ShiftReport({ shiftId }: Props) {
  // 🔴 سطح `'SCREEN'` است، نه `'PRINT'` — اپراتور این گزارش را چاپ/عکس می‌گیرد ولی
  // OQ-5 = الف فهرست سطح‌های چاپ را روی دو مورد بست (فیش فروش و برگهٔ لیبل، کارت ۰۵).
  // قرارداد جاروب بند ۵: از واژهٔ «چاپ» در کاربرد یک صفحه سطح چاپ استنتاج نمی‌شود.
  const { formatMoney: fmt } = useMoney()
  const { data, isLoading } = useShiftDetail(shiftId)

  if (isLoading) return <p className="text-sm text-muted-foreground">در حال بارگذاری گزارش...</p>
  if (!data) return null

  const { shift, paymentBreakdown, invoiceCount } = data.data

  return (
    <Card className="p-4 space-y-4 text-sm">
      <div className="flex items-center gap-2 font-semibold">
        <KeenIcon icon="receipt-square" className="size-4 text-muted-foreground" />
        گزارش شیفت
      </div>

      {/* تفکیک پرداخت به روش */}
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b text-muted-foreground">
            <th className="py-1 text-start font-normal">روش پرداخت</th>
            <th className="py-1 text-end font-normal">تعداد</th>
            <th className="py-1 text-end font-normal">مبلغ</th>
          </tr>
        </thead>
        <tbody>
          {paymentBreakdown.length === 0 ? (
            <tr><td colSpan={3} className="py-2 text-muted-foreground">بدون پرداخت</td></tr>
          ) : paymentBreakdown.map((row) => (
            <tr key={row.method} className="border-b border-border/50">
              <td className="py-1.5">{METHOD_LABEL[row.method]}</td>
              <td className="py-1.5 text-end font-mono">{row._count.id}</td>
              <td className="py-1.5 text-end font-mono">{fmt(row._sum.amount ?? 0)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="flex justify-between text-muted-foreground">
        <span>تعداد فاکتور تأییدشده</span>
        <span className="font-mono">{invoiceCount}</span>
      </div>

      {shift.status === 'CLOSED' && (
        <div className="space-y-1 border-t pt-3">
          <div className="flex justify-between">
            <span className="text-muted-foreground">نقد انتظاری</span>
            <span className="font-mono">{fmt(shift.expectedCash ?? 0)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">نقد شمارش‌شده</span>
            <span className="font-mono">{fmt(shift.countedCash ?? 0)}</span>
          </div>
          <div className={`flex justify-between font-semibold ${(shift.difference ?? 0) !== 0 ? 'text-destructive' : 'text-success'}`}>
            <span>مغایرت</span>
            <span className="font-mono">{fmt(shift.difference ?? 0)}</span>
          </div>
          {shift.note && (
            <p className="text-xs text-muted-foreground pt-1">یادداشت: {shift.note}</p>
          )}
        </div>
      )}
    </Card>
  )
}
