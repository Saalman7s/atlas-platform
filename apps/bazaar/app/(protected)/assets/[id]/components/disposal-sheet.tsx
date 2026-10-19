// فاز ۲۱ — سیشیت واگذاری دارایی ثابت (کارت ۱۱).
//
// Source چیدمان Sheet + نمایش نتیجه پیش از تأیید:
//   apps/bazaar/app/(protected)/periods/[id]/components/valuation-snapshot-sheet.tsx
// Source انضباط «نتیجه پیش از فعال‌شدن دکمه، تاییدیهٔ صریح»:
//   apps/bazaar/app/(protected)/periods/[id]/components/reopen-period-panel.tsx
//
// 🔴 نامتقارنی بند ۶ سند: result > 0 (سود) وارد netProfit نمی‌شود — ردیف جدا در
// گزارش. result < 0 (زیان) یک ExpenseDoc سیستمی PERIOD_COST ساخته می‌شود.
// این صفحه این تفاوت را صریح نمایش می‌دهد؛ آن را «تصحیح» نمی‌کند.
//
// 🔴 تاریخ: JalaliDatePicker یک رشتهٔ ISO date-only برمی‌گرداند — سمت سرور
// startOfTehranDay آن را به درستی تبدیل می‌کند (AGENTS.md: تله افست +۰۳:۳۰ تهران).
'use client'

import { useState } from 'react'
import { JalaliDatePicker } from '@atlas/persian-date'
import {
  Alert,
  AlertDescription,
  AlertIcon,
  Button,
  Checkbox,
  Input,
  KeenIcon,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  Textarea,
} from '@atlas/ui'
import { formatToman } from '@/app/(protected)/products/lib/format'
import type { DisposeKind } from '../hooks/use-asset-detail'
import { useDisposeAsset } from '../hooks/use-asset-detail'

const KIND_LABEL: Record<DisposeKind, string> = {
  SALE: 'فروش',
  SCRAP: 'اسقاط',
  LOSS: 'زیان (سرقت/آتش‌سوزی/…)',
}

interface Props {
  assetId: string
  assetName: string
  /** ارزش دفتری جاری از card 06's GET — محاسبه سمت کلاینت ممنوع (کارت ۱۱ must) */
  bookValue: number
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function DisposalSheet({ assetId, assetName, bookValue, open, onOpenChange }: Props) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>واگذاری دارایی</SheetTitle>
        </SheetHeader>
        {open && (
          <DisposalSheetBody
            assetId={assetId}
            assetName={assetName}
            bookValue={bookValue}
            onDone={() => onOpenChange(false)}
          />
        )}
      </SheetContent>
    </Sheet>
  )
}

function DisposalSheetBody({
  assetId,
  assetName,
  bookValue,
  onDone,
}: {
  assetId: string
  assetName: string
  bookValue: number
  onDone: () => void
}) {
  const [kind, setKind] = useState<DisposeKind>('SALE')
  const [disposedAt, setDisposedAt] = useState<string>('')
  const [proceedsStr, setProceedsStr] = useState<string>('0')
  const [note, setNote] = useState<string>('')
  const [confirmed, setConfirmed] = useState(false)

  const dispose = useDisposeAsset(assetId)

  // عایدی برای SCRAP/LOSS همیشه صفر — API هم همین را اعتبارسنجی می‌کند
  const proceeds = kind === 'SALE' ? (parseInt(proceedsStr.replace(/,/g, ''), 10) || 0) : 0
  const gainOrLoss = proceeds - bookValue // مثبت = سود، منفی = زیان، صفر = خنثی

  const isValid = disposedAt.length > 0 && confirmed && !dispose.isPending

  async function handleSubmit() {
    if (!isValid) return
    await dispose.mutateAsync({
      kind,
      disposedAt,
      proceeds,
      note: note.trim() || null,
    })
    onDone()
  }

  return (
    <>
      <SheetBody className="space-y-5">
        {/* هشدار برگشت‌ناپذیری — عیناً الگوی reopen-period-panel.tsx */}
        <Alert variant="destructive" appearance="light">
          <AlertIcon>
            <KeenIcon icon="warning" />
          </AlertIcon>
          <AlertDescription>
            واگذاری دارایی برگشت‌ناپذیر است. هر دارایی فقط یک‌بار واگذار می‌شود و پس از
            ثبت، استهلاک ماه‌های آینده متوقف می‌شود.
          </AlertDescription>
        </Alert>

        {/* نام دارایی */}
        <div className="rounded-md border border-border bg-muted/30 p-3">
          <span className="text-xs text-muted-foreground block mb-1">دارایی</span>
          <span className="text-sm font-medium">{assetName}</span>
        </div>

        {/* نوع واگذاری */}
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">نوع واگذاری</Label>
          <Select value={kind} onValueChange={(v) => setKind(v as DisposeKind)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(KIND_LABEL) as DisposeKind[]).map((k) => (
                <SelectItem key={k} value={k}>
                  {KIND_LABEL[k]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {kind !== 'SALE' && (
            <p className="text-xs text-muted-foreground">
              اسقاط و زیان عایدی ندارند — مبلغ صفر در نظر گرفته می‌شود.
            </p>
          )}
        </div>

        {/* تاریخ واگذاری — JalaliDatePicker امن است (بدون گذر از UTC) */}
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">تاریخ واگذاری</Label>
          <JalaliDatePicker value={disposedAt} onChange={setDisposedAt} />
          {disposedAt && (
            <p className="text-xs text-muted-foreground">
              ⚠️ استهلاک ماه واگذاری باید پیش از این اجرا شده باشد — در غیر این صورت API رد
              می‌کند.
            </p>
          )}
        </div>

        {/* عایدی فروش — فقط برای SALE */}
        {kind === 'SALE' && (
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">عایدی فروش (تومان)</Label>
            <Input
              type="text"
              inputMode="numeric"
              value={proceedsStr}
              onChange={(e) => setProceedsStr(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="مبلغ به تومان"
            />
          </div>
        )}

        {/* یادداشت */}
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">یادداشت (اختیاری)</Label>
          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            placeholder="…"
          />
        </div>

        {/* ─── نمایش محاسبهٔ پیش از ثبت ─── */}
        <div className="rounded-md border border-border p-3 space-y-2 bg-card">
          <span className="text-xs text-muted-foreground font-medium block">
            محاسبهٔ نتیجه — پیش از ثبت
          </span>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">ارزش دفتری جاری</span>
            <span className="font-mono font-medium">{formatToman(bookValue)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">عایدی</span>
            <span className="font-mono font-medium">{formatToman(proceeds)}</span>
          </div>
          <div className="border-t border-border pt-2">
            {gainOrLoss > 0 ? (
              // 🔴 بند ۶ سند: سود واگذاری جداگانه نمایش داده می‌شود و وارد netProfit
              // نمی‌شود. متن نمایشی exact همان‌جا است که کارت ۱۱ must می‌خواهد:
              // asset-detail.tsx → DisposalReadOnly. در این پیش‌نمایش توضیح ساده‌تری
              // داده می‌شود تا یک رشته دقیقاً در یک فایل باشد.
              <Alert variant="warning" appearance="light">
                <AlertIcon>
                  <KeenIcon icon="information-2" />
                </AlertIcon>
                <AlertDescription className="space-y-1">
                  <div className="font-medium">
                    سود واگذاری: {formatToman(gainOrLoss)}
                  </div>
                  <div className="text-xs">
                    این مبلغ وارد درآمد یا سود دوره نمی‌شود — در گزارش دوره
                    جداگانه نمایش داده می‌شود (فاز ۲۴ — درآمد غیرعملیاتی).
                  </div>
                </AlertDescription>
              </Alert>
            ) : gainOrLoss < 0 ? (
              // زیان — ExpenseDoc PERIOD_COST ساخته می‌شود
              <Alert variant="destructive" appearance="light">
                <AlertIcon>
                  <KeenIcon icon="information-2" />
                </AlertIcon>
                <AlertDescription className="space-y-1">
                  <div className="font-medium">
                    زیان واگذاری — {formatToman(Math.abs(gainOrLoss))} هزینهٔ دوره می‌شود
                  </div>
                  <div className="text-xs">
                    یک سند هزینهٔ سیستمی (PERIOD_COST) به مبلغ فوق ساخته می‌شود و در
                    سود دورهٔ همین ماه لحاظ می‌شود.
                  </div>
                </AlertDescription>
              </Alert>
            ) : (
              // خنثی
              <Alert variant="info" appearance="light">
                <AlertIcon>
                  <KeenIcon icon="information-2" />
                </AlertIcon>
                <AlertDescription>
                  خنثی — ارزش دفتری برابر عایدی است. هیچ سند هزینه‌ای ساخته نمی‌شود.
                </AlertDescription>
              </Alert>
            )}
          </div>
        </div>

        {/* تاییدیهٔ صریح — الگوی reopen-period-panel.tsx */}
        <div className="flex items-start gap-2 pt-1">
          <Checkbox
            id="disposal-confirm"
            checked={confirmed}
            onCheckedChange={(c) => setConfirmed(c === true)}
            className="mt-0.5"
          />
          <Label htmlFor="disposal-confirm" className="cursor-pointer font-normal text-sm leading-relaxed">
            می‌دانم که این عملیات برگشت‌ناپذیر است — این دارایی پس از واگذاری قابل ویرایش
            یا اجرای استهلاک مجدد نخواهد بود.
          </Label>
        </div>
      </SheetBody>

      <SheetFooter>
        <Button variant="outline" onClick={onDone} disabled={dispose.isPending}>
          انصراف
        </Button>
        <Button
          variant="destructive"
          disabled={!isValid}
          onClick={handleSubmit}
        >
          {dispose.isPending ? 'در حال ثبت...' : 'ثبت واگذاری'}
        </Button>
      </SheetFooter>
    </>
  )
}
