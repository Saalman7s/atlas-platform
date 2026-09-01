// Source: vendor/metronic/.../store-client/checkout/order-summary/components/order.tsx
// کل کارت با bg-accent/50، CardHeader/CardTitle «جمع فاکتور»، CardContent با زیرعنوان
// «جزئیات قیمت» و ردیف‌های تفکیک، CardFooter برای «قابل پرداخت» پررنگ — دقیقاً همان
// ساختار Order.tsx بالا. عدد برجستهٔ صفحه باید همان عددی باشد که اپراتور به مشتری می‌گوید.
'use client'

import { Button, Card, CardContent, CardFooter, CardHeader, CardTitle, Input, KeenIcon, Label } from '@atlas/ui'
import { formatToman } from '../../products/lib/format'
import type { CartTotals } from '@/lib/pricing/compute-cart-totals'

interface Props {
  totals: CartTotals
  /** سهم شرکت پشتیبان از پیش‌نمایش پنل پشتیبان — ۰ یعنی بدون طرح */
  sponsorAmount: number
  sponsorLabel: string | null
  /** تخفیف دستی: فقط برای مدیر. برای اپراتور اصلاً نشان داده نمی‌شود. */
  canApplyManualDiscount: boolean
  manualDiscountInput: string
  onManualDiscountChange: (value: string) => void
}

export function PosTotals({
  totals,
  sponsorAmount,
  sponsorLabel,
  canApplyManualDiscount,
  manualDiscountInput,
  onManualDiscountChange,
}: Props) {
  const customerAmount = Math.max(0, totals.payable - sponsorAmount)
  const savings = totals.itemDiscount + totals.manualDiscount

  return (
    <Card className="bg-accent/50">
      <CardHeader className="px-5">
        <CardTitle>جمع فاکتور</CardTitle>
      </CardHeader>

      <CardContent className="px-5 py-4 space-y-2">
        <h4 className="text-sm font-medium text-mono mb-3.5">
          {totals.subtotal > 0 ? 'جزئیات قیمت' : 'سبد خالی'}
        </h4>

        <div className="flex justify-between items-center">
          <span className="text-sm font-normal text-secondary-foreground">جمع کل</span>
          <span className="text-sm font-medium text-mono">{formatToman(totals.subtotal)}</span>
        </div>

        {totals.itemDiscount > 0 && (
          <div className="flex justify-between items-center">
            <span className="text-sm font-normal text-secondary-foreground">تخفیف کالاها</span>
            <span className="text-sm font-medium text-success">−{formatToman(totals.itemDiscount)}</span>
          </div>
        )}

        {canApplyManualDiscount && (
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="pos-manual-discount" className="text-sm font-normal text-secondary-foreground shrink-0">
              تخفیف دستی
            </Label>
            <div className="flex items-center gap-1.5">
              {totals.manualDiscount > 0 && (
                <Button
                  variant="ghost"
                  mode="icon"
                  size="icon"
                  aria-label="حذف تخفیف دستی"
                  onClick={() => onManualDiscountChange('')}
                >
                  <KeenIcon icon="cross" className="size-3.5" />
                </Button>
              )}
              <Input
                id="pos-manual-discount"
                type="number"
                min={0}
                variant="sm"
                dir="ltr"
                className="w-36 text-end font-mono"
                placeholder="۰"
                value={manualDiscountInput}
                onChange={(e) => onManualDiscountChange(e.target.value)}
              />
            </div>
          </div>
        )}

        {sponsorAmount > 0 && (
          <div className="flex justify-between items-center">
            <span className="text-sm font-normal text-secondary-foreground">سهم {sponsorLabel ?? 'شرکت پشتیبان'}</span>
            <span className="text-sm font-medium text-success">−{formatToman(sponsorAmount)}</span>
          </div>
        )}
      </CardContent>

      <CardFooter className="flex items-end justify-between px-5">
        <div>
          <span className="text-sm font-normal text-secondary-foreground">قابل پرداخت</span>
          {savings + sponsorAmount > 0 && (
            <p className="text-xs text-success mt-0.5">
              {formatToman(savings + sponsorAmount)} صرفه‌جویی
            </p>
          )}
        </div>
        <span className="font-mono text-2xl font-bold tabular-nums text-mono" data-testid="pos-payable">
          {formatToman(customerAmount)}
        </span>
      </CardFooter>
    </Card>
  )
}
