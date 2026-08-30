// جمع فاکتور در صفحهٔ فروش — عدد برجستهٔ صفحه باید همان عددی باشد که اپراتور به مشتری
// می‌گوید. قبلاً «جمع کل» (پیش از تخفیف) درشت بود و «پرداختی مشتری» پایین‌تر و کم‌رنگ‌تر.
'use client'

import { Button, Card, Input, KeenIcon, Label } from '@atlas/ui'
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
    <Card className="p-4 space-y-3">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">جمع کل ({totals.subtotal > 0 ? 'پیش از تخفیف' : 'سبد خالی'})</span>
        <span className="font-mono">{formatToman(totals.subtotal)}</span>
      </div>

      {totals.itemDiscount > 0 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">تخفیف کالاها</span>
          <span className="font-mono text-success">−{formatToman(totals.itemDiscount)}</span>
        </div>
      )}

      {canApplyManualDiscount && (
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="pos-manual-discount" className="text-sm text-muted-foreground shrink-0">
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
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">سهم {sponsorLabel ?? 'شرکت پشتیبان'}</span>
          <span className="font-mono text-success">−{formatToman(sponsorAmount)}</span>
        </div>
      )}

      <div className="flex items-end justify-between border-t border-border pt-3">
        <div>
          <span className="text-sm font-medium">قابل پرداخت</span>
          {savings + sponsorAmount > 0 && (
            <p className="text-xs text-success mt-0.5">
              {formatToman(savings + sponsorAmount)} صرفه‌جویی
            </p>
          )}
        </div>
        <span className="font-mono text-2xl font-bold tabular-nums" data-testid="pos-payable">
          {formatToman(customerAmount)}
        </span>
      </div>
    </Card>
  )
}
