// فاز ۱۷ گام ۵ — دکمهٔ بستن دوره، دروازهٔ پیش‌بررسی، و دیالوگ تأیید (کارت ۱۰).
//
// 🔴 بند «باید» کارت ۱۰: دکمهٔ بستن تا وقتی GET …/preflight حتی یک یافته برمی‌گرداند
// غیرفعال است، و هر یافته با شماره سند مقصر به فارسی فهرست می‌شود — نه فقط یک tooltip.
// بررسی سمت سرور (کارت ۰۶) preflight را دوباره اجرا می‌کند؛ این‌جا فقط راحتی کاربر
// است، نه تنها خط دفاع.
//
// ق۱۴: دیالوگ تأیید فصل را نام می‌برد و شرایط بازگشایی را می‌گوید، نه غیرقابل‌برگشت
// بودن — آن جمله دیگر درست نیست.
//
// کارت ۱۷: دو یافتهٔ OPENING_SEED_MISSING و PERIOD_END_SNAPSHOT_MISSING کنار خودشان
// دکمهٔ «محاسبهٔ ارزش موجودی» دارند که ValuationSnapshotSheet را با تاریخ/basis ثابت
// (از خودِ یافته، نه از ورودی کاربر) باز می‌کند.
//
// فاز ۲۱ کارت ۱۳ (fixed-assets.md §۵-۴، PACK ق۷): یافتهٔ DEPRECIATION_MONTHS_MISSING
// هم به همین فهرست اضافه شده — بلاکر است (بستن غیرفعال می‌ماند، بدون تغییر در این فایل؛
// preflight سرور/کارت ۰۹ همین حالا این را در findings می‌گذارد)، فقط کنارش لینک
// «اجرای استهلاک ماه‌های جامانده» به /assets/depreciation اضافه شده تا بن‌بست نشود.
'use client'

import Link from 'next/link'
import { useState } from 'react'
import {
  Alert,
  AlertDescription,
  AlertIcon,
  AlertTitle,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardHeading,
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  KeenIcon,
  Label,
  RadioGroup,
  RadioGroupItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
} from '@atlas/ui'
import { PAYMENT_METHOD_LABEL, type PaymentMethod } from '@/app/(protected)/purchases/types'
import { tehranDayKey } from '@/lib/reports/date-range'
import type { ValuationBasis } from '@/lib/inventory/valuation-as-of'
import { useClosePeriod, usePeriodPreflight, type ClosePeriodPayload } from '../hooks/use-period-detail'
import { ValuationSnapshotSheet } from './valuation-snapshot-sheet'

/** یافته ⟹ basis + تاریخِ همان یافته (ق۲: هرگز از ورودی کاربر). */
const VALUATION_FINDING_TARGET: Partial<Record<string, { basis: ValuationBasis; useEndDate: boolean }>> = {
  OPENING_SEED_MISSING: { basis: 'OPENING_SEED', useEndDate: false },
  PERIOD_END_SNAPSHOT_MISSING: { basis: 'PERIOD_END', useEndDate: true },
}

/** فاز ۲۱ ق۷ — یافتهٔ کدها ⟹ لینک رفع. فقط DEPRECIATION_MONTHS_MISSING دارد؛
 *  Partial<Record<...>> همان الگوی VALUATION_FINDING_TARGET بالا. */
const FINDING_FIX_LINK: Partial<Record<string, { href: string; label: string }>> = {
  DEPRECIATION_MONTHS_MISSING: { href: '/assets/depreciation', label: 'اجرای استهلاک ماه‌های جامانده' },
}

export function ClosePeriodPanel({
  id,
  jalaliYear,
  quarter,
  startDate,
  endDate,
}: {
  id: string
  jalaliYear: number
  quarter: number
  startDate: string
  endDate: string
}) {
  const preflight = usePeriodPreflight(id, true)
  const closePeriod = useClosePeriod(id)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [settlement, setSettlement] = useState<'RETAINED' | 'PAID'>('RETAINED')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CARD_TRANSFER')
  const [valuationTarget, setValuationTarget] = useState<{ basis: ValuationBasis; dateOnly: string } | null>(null)

  const findings = preflight.data?.data.findings ?? []
  const ready = preflight.data?.data.ready ?? false
  const canClose = ready && !preflight.isLoading && !closePeriod.isPending

  async function handleConfirm() {
    const payload: ClosePeriodPayload =
      settlement === 'PAID' ? { settlement, paymentMethod } : { settlement }
    await closePeriod.mutateAsync(payload)
    setConfirmOpen(false)
  }

  return (
    <>
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              بستن دورهٔ {jalaliYear.toLocaleString('fa-IR')} فصل {quarter.toLocaleString('fa-IR')}
            </DialogTitle>
          </DialogHeader>
          <DialogBody className="space-y-4">
            {/* ق۱۴ — نام فصل + شرایط بازگشایی، هرگز «برگشت‌پذیر نیست» */}
            <p className="text-sm text-muted-foreground leading-6">
              پس از بستن، بازگشایی این دوره فقط با نقش مدیر ارشد و با پشتیبان الزامی
              (بکاپ کامل همهٔ دوره‌ها) امکان دارد.
            </p>

            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">تسویهٔ سود ذی‌نفعان</Label>
              <RadioGroup
                value={settlement}
                onValueChange={(v) => setSettlement(v as 'RETAINED' | 'PAID')}
                className="gap-2"
              >
                <div className="flex items-start gap-2 rounded-md border border-border p-2.5">
                  <RadioGroupItem value="RETAINED" id="settlement-retained" className="mt-0.5" />
                  <Label htmlFor="settlement-retained" className="cursor-pointer font-normal flex flex-col gap-0.5">
                    <span className="text-sm font-medium text-foreground">انباشت (RETAINED)</span>
                    <span className="text-xs text-muted-foreground">رویهٔ استاندارد — سود در سرمایه می‌ماند</span>
                  </Label>
                </div>
                <div className="flex items-start gap-2 rounded-md border border-border p-2.5">
                  <RadioGroupItem value="PAID" id="settlement-paid" className="mt-0.5" />
                  <Label htmlFor="settlement-paid" className="cursor-pointer font-normal flex flex-col gap-0.5">
                    <span className="text-sm font-medium text-foreground">پرداخت (PAID)</span>
                    <span className="text-xs text-muted-foreground">
                      پشتیبانی می‌شود ولی رویهٔ فعلی نیست — سود همین حالا به ذی‌نفعان پرداخت می‌شود
                    </span>
                  </Label>
                </div>
              </RadioGroup>
            </div>

            {settlement === 'PAID' && (
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">روش پرداخت</Label>
                <Select value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as PaymentMethod)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(PAYMENT_METHOD_LABEL) as PaymentMethod[]).map((m) => (
                      <SelectItem key={m} value={m}>
                        {PAYMENT_METHOD_LABEL[m]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)} disabled={closePeriod.isPending}>
              انصراف
            </Button>
            <Button variant="primary" onClick={handleConfirm} disabled={closePeriod.isPending}>
              {closePeriod.isPending ? 'در حال بستن...' : 'بستن دوره'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Card>
        <CardHeader className="flex-wrap items-center justify-between gap-2.5">
          <CardHeading>پیش‌بررسی بستن دوره</CardHeading>
          <Button
            variant="primary"
            disabled={!canClose}
            onClick={() => setConfirmOpen(true)}
          >
            <KeenIcon icon="lock" className="size-4" />
            بستن دوره
          </Button>
        </CardHeader>
        <CardContent className="space-y-3 pb-5">
          {preflight.isLoading ? (
            <Skeleton className="h-16 w-full rounded-md" />
          ) : findings.length === 0 ? (
            <Alert variant="success" appearance="light">
              <AlertIcon>
                <KeenIcon icon="check-circle" />
              </AlertIcon>
              <AlertTitle>همهٔ پیش‌شرط‌ها برآورده است</AlertTitle>
              <AlertDescription>این دوره آماده بستن است.</AlertDescription>
            </Alert>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Badge variant="destructive" appearance="light" size="sm">
                  {findings.length.toLocaleString('fa-IR')} مورد
                </Badge>
                <span className="text-sm text-muted-foreground">
                  تا رفع همهٔ موارد زیر، بستن دوره غیرفعال است.
                </span>
              </div>
              <ul className="space-y-1.5">
                {findings.map((finding, idx) => {
                  const valuationTargetSpec = VALUATION_FINDING_TARGET[finding.code]
                  const fixLink = FINDING_FIX_LINK[finding.code]
                  return (
                    <li
                      key={`${finding.code}-${idx}`}
                      className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-2.5 text-sm text-foreground"
                    >
                      <KeenIcon icon="information-2" className="size-4 mt-0.5 text-destructive shrink-0" />
                      <span className="flex-1">{finding.message}</span>
                      {valuationTargetSpec && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="shrink-0"
                          onClick={() =>
                            setValuationTarget({
                              basis: valuationTargetSpec.basis,
                              dateOnly: tehranDayKey(new Date(valuationTargetSpec.useEndDate ? endDate : startDate)),
                            })
                          }
                        >
                          محاسبهٔ ارزش موجودی
                        </Button>
                      )}
                      {/* فاز ۲۱ ق۷ — بلاکر DEPRECIATION_MONTHS_MISSING بدون راه فرار یک
                          بن‌بست است؛ این لینک همان‌جا به صفحهٔ اجرای استهلاک می‌برد. */}
                      {fixLink && (
                        <Button variant="outline" size="sm" className="shrink-0" asChild>
                          <Link href={fixLink.href}>{fixLink.label}</Link>
                        </Button>
                      )}
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      <ValuationSnapshotSheet
        open={valuationTarget !== null}
        onOpenChange={(open) => {
          if (!open) setValuationTarget(null)
        }}
        periodId={id}
        basis={valuationTarget?.basis ?? 'PERIOD_END'}
        dateOnly={valuationTarget?.dateOnly ?? ''}
      />
    </>
  )
}
