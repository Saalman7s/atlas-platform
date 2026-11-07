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
// فاز ۲۱ کارت ۲۴ (fixed-assets.md §۵-۴، 🔴 ق۷ پک superseded — ۰۴ به س۳، ۱۴۰۵/۰۷/۲۸):
// یافتهٔ DEPRECIATION_MONTHS_MISSING دیگر بلاکر نیست، severity='warning' است — با
// تُن هشدار (Alert warning) رندر می‌شود، کنارش همان لینک «اجرای استهلاک ماه‌های
// جامانده» می‌ماند، به‌علاوهٔ یک چک‌باکس تاییدیه. بستن فعال است وقتی صفر بلاکر باقی
// مانده و هر هشدار تیک خورده؛ کدهای تیک‌خورده در بدنهٔ POST …/close می‌روند —
// بررسی واقعی سمت سرور است (`preflightBlocksClose`, close-period.ts)، این‌جا فقط
// راحتی کاربر.
'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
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
  Checkbox,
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
import type { PreflightFinding, PreflightFindingCode } from '@/lib/periods/collect-period-inputs'
import type { DepreciationCoverage } from '@/app/(protected)/periods/types'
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

/**
 * فاز ۲۱ کارت ۲۴ — متن چک‌باکس تاییدیهٔ هر هشدار. ماه‌های جامانده را از خودِ پیامِ
 * preflight (collect-period-inputs.ts) استخراج می‌کند — یک رشتهٔ ماه دومی این‌جا
 * دوباره ساخته نمی‌شود که از پیام اصلی واگرا شود. اگر الگوی پیام هر دلیلی تغییر کرد
 * (یا کد هشدار تازه‌ای بعداً اضافه شد)، فال‌بک پیام خام preflight را داخل گیومه
 * می‌آورد — چک‌باکس هرگز بی‌متن نمی‌ماند.
 */
function depreciationAckLabel(finding: PreflightFinding): string {
  const months = finding.message.match(/استهلاک ماه‌های (.+) هنوز اجرا نشده است/)?.[1]
  return months
    ? `می‌دانم استهلاک ماه‌های ${months} ثبت نشده و سود این دوره بیش از واقع نمایش داده می‌شود`
    : `می‌دانم که «${finding.message}» — سود این دوره ممکن است بیش از واقع نمایش داده شود`
}

const WARNING_ACK_LABEL: Partial<Record<string, (finding: PreflightFinding) => string>> = {
  DEPRECIATION_MONTHS_MISSING: depreciationAckLabel,
}

function warningAckLabel(finding: PreflightFinding): string {
  const build = WARNING_ACK_LABEL[finding.code]
  return build ? build(finding) : `می‌دانم که «${finding.message}»`
}

export function ClosePeriodPanel({
  id,
  jalaliYear,
  quarter,
  startDate,
  endDate,
  depreciationCoverage,
}: {
  id: string
  jalaliYear: number
  quarter: number
  startDate: string
  endDate: string
  /** فاز ۲۱ کارت ۳۳ (ق۱۲ ۴ب) — وضعیت پوشش استهلاک؛ همیشه نشان داده می‌شود.
   *  برای COVERED + مدیر: چک‌باکس تأیید اختیاری. */
  depreciationCoverage: DepreciationCoverage
}) {
  const { data: session } = useSession()
  const isAdmin = session?.user?.role === 'ADMIN' || session?.user?.role === 'SUPER_ADMIN'
  const preflight = usePeriodPreflight(id, true)
  const closePeriod = useClosePeriod(id)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [settlement, setSettlement] = useState<'RETAINED' | 'PAID'>('RETAINED')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CARD_TRANSFER')
  const [valuationTarget, setValuationTarget] = useState<{ basis: ValuationBasis; dateOnly: string } | null>(null)
  const [acknowledgedCodes, setAcknowledgedCodes] = useState<PreflightFindingCode[]>([])
  /** فاز ۲۱ کارت ۳۳ (ق۱۲ بند ۲الف) — تأیید اختیاری مدیر هنگام بستن، فقط برای COVERED. */
  const [approveDepreciation, setApproveDepreciation] = useState(false)

  const findings = preflight.data?.data.findings ?? []
  const blockerFindings = findings.filter((f) => f.severity === 'blocker')
  const warningFindings = findings.filter((f) => f.severity === 'warning')

  // فاز ۲۱ کارت ۲۴ — اگر محتوای هشدارها عوض شود (مثلاً ماه جامانده‌ای اجرا شد و
  // فهرست ماه‌ها در پیام کوتاه شد)، تاییدیهٔ قبلی روی همان `code` دیگر معتبر نیست؛
  // خواندن یک متن کهنه و تیک‌زدن کافی نیست باید هشدار *فعلی* تایید شود. سخت‌گیرتر از
  // متن کارت که فقط «هر کد» را می‌خواست.
  const warningSignature = warningFindings.map((f) => `${f.code}:${f.message}`).join('|')
  useEffect(() => {
    setAcknowledgedCodes([])
  }, [warningSignature])

  const canClose =
    blockerFindings.length === 0 &&
    warningFindings.every((f) => acknowledgedCodes.includes(f.code)) &&
    !preflight.isLoading &&
    !closePeriod.isPending

  function toggleAck(code: PreflightFindingCode, checked: boolean) {
    setAcknowledgedCodes((prev) => {
      if (checked) return prev.includes(code) ? prev : [...prev, code]
      return prev.filter((c) => c !== code)
    })
  }

  async function handleConfirm() {
    const base = settlement === 'PAID' ? { settlement, paymentMethod } : { settlement }
    const payload: ClosePeriodPayload = {
      ...base,
      acknowledgedWarnings: warningFindings.map((f) => f.code),
      // فاز ۲۱ کارت ۳۳ — فقط وقتی مدیر تیک زده و دوره COVERED است؛ سایر حالات مقدار
      // false فرستاده نمی‌شود تا سرور schema‌اش را ساده نگه دارد.
      ...(approveDepreciation && isAdmin && depreciationCoverage === 'COVERED'
        ? { approveDepreciation: true }
        : {}),
    }
    try {
      await closePeriod.mutateAsync(payload)
      setConfirmOpen(false)
    } catch {
      // سرور preflight را داخل تراکنش دوباره اجرا می‌کند؛ اگر هم‌زمان چیزی عوض شده
      // (بلاکر تازه یا هشدار تازه)، همین GET را دوباره بخوان تا پنل فهرست تازه را
      // نشان دهد — همان رفرشی که reopen-period-panel روی ۴۰۹ انجام می‌دهد.
      preflight.refetch()
    }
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

            {/* فاز ۲۱ کارت ۳۳ (ق۱۲ ۴ب) — وضعیت پوشش استهلاک همیشه نشان داده می‌شود.
                برای مدیر و COVERED: چک‌باکس اختیاری تأیید. PARTIAL/NO_ASSET_REGISTER فقط
                نمایش وضعیت دارند — تأیید روی آن‌ها نیست (پاسخ ۰۴). */}
            {depreciationCoverage !== 'NO_ASSET_REGISTER' && (
              <div className="space-y-2 rounded-md border border-border p-3">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <KeenIcon
                    icon={depreciationCoverage === 'COVERED' ? 'check-circle' : 'information-2'}
                    className={`size-3.5 ${depreciationCoverage === 'COVERED' ? 'text-success' : 'text-warning'}`}
                  />
                  <span>
                    {depreciationCoverage === 'COVERED'
                      ? 'استهلاک این دوره کامل محاسبه شده'
                      : 'استهلاک برخی ماه‌های این دوره محاسبه نشده'}
                  </span>
                </div>
                {isAdmin && depreciationCoverage === 'COVERED' && (
                  <div className="flex items-start gap-2 pt-1">
                    <Checkbox
                      id="close-approve-depreciation"
                      checked={approveDepreciation}
                      onCheckedChange={(c) => setApproveDepreciation(c === true)}
                      className="mt-0.5"
                    />
                    <Label htmlFor="close-approve-depreciation" className="cursor-pointer font-normal text-sm">
                      تأیید استهلاک این دوره توسط مدیر
                    </Label>
                  </div>
                )}
              </div>
            )}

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
            <div className="space-y-3">
              {blockerFindings.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="destructive" appearance="light" size="sm">
                      {blockerFindings.length.toLocaleString('fa-IR')} مورد
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      تا رفع همهٔ موارد زیر، بستن دوره غیرفعال است.
                    </span>
                  </div>
                  <ul className="space-y-1.5">
                    {blockerFindings.map((finding, idx) => {
                      const valuationTargetSpec = VALUATION_FINDING_TARGET[finding.code]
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
                                  dateOnly: tehranDayKey(
                                    new Date(valuationTargetSpec.useEndDate ? endDate : startDate),
                                  ),
                                })
                              }
                            >
                              محاسبهٔ ارزش موجودی
                            </Button>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )}

              {/* فاز ۲۱ کارت ۲۴ (س۳) — warning: رد نمی‌کند، با تاییدیهٔ صریح کاربر
                  ادامه می‌یابد. تُن warning (نه destructive)، لینک رفع کنارش می‌ماند،
                  به‌علاوهٔ چک‌باکسی که باید تیک بخورد. */}
              {warningFindings.length > 0 && (
                <div className="space-y-2">
                  {warningFindings.map((finding, idx) => {
                    const fixLink = FINDING_FIX_LINK[finding.code]
                    const checkboxId = `close-warning-ack-${finding.code}-${idx}`
                    const checked = acknowledgedCodes.includes(finding.code)
                    return (
                      <Alert key={`${finding.code}-${idx}`} variant="warning" appearance="light">
                        <AlertIcon>
                          <KeenIcon icon="information-2" />
                        </AlertIcon>
                        <AlertDescription className="flex w-full flex-col gap-2.5">
                          <div className="flex items-start gap-2">
                            <span className="flex-1">{finding.message}</span>
                            {fixLink && (
                              <Button variant="outline" size="sm" className="shrink-0" asChild>
                                <Link href={fixLink.href}>{fixLink.label}</Link>
                              </Button>
                            )}
                          </div>
                          <div className="flex items-start gap-2">
                            <Checkbox
                              id={checkboxId}
                              checked={checked}
                              onCheckedChange={(c) => toggleAck(finding.code, c === true)}
                              className="mt-0.5"
                            />
                            <Label htmlFor={checkboxId} className="cursor-pointer font-normal text-sm">
                              {warningAckLabel(finding)}
                            </Label>
                          </div>
                        </AlertDescription>
                      </Alert>
                    )
                  })}
                </div>
              )}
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
