// فاز ۲۱ — سیشیت واگذاری دارایی ثابت (کارت ۱۱).
//
// Source چیدمان Sheet + نمایش نتیجه پیش از تأیید:
//   apps/bazaar/app/(protected)/periods/[id]/components/valuation-snapshot-sheet.tsx
// Source انضباط «نتیجه پیش از فعال‌شدن دکمه، تاییدیهٔ صریح»:
//   apps/bazaar/app/(protected)/periods/[id]/components/reopen-period-panel.tsx
//
// 🔴 ق۱۰ پک فاز ۲۱ (۰۴ به س۲، ۱۴۰۵/۰۷/۲۸ — کارت‌های ۱۹-۲۳ آن را ساختند، کارت ۲۴ این
// کپشن را هم‌راستا کرد): سود و زیان واگذاری هر دو غیرعملیاتی‌اند، هیچ‌کدام ExpenseDoc
// نمی‌سازد، و هر دو جزء سود یا زیان خالص *دورهٔ تاریخ واگذاری* هستند (منبع یکتا:
// AssetDisposal.result). نامتقارنی قدیمی (سود بیرون از سود، زیان ExpenseDoc) دیگر
// درست نیست — هر دو کپشن زیر همین واقعیت تازه را می‌گویند.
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
import { useMoney } from '@/hooks/use-money'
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
  const { formatMoney: fmt, parseMoneyInput, rialEquivalentHint, moneyInputValue, unitLabel } = useMoney()
  const [kind, setKind] = useState<DisposeKind>('SALE')
  const [disposedAt, setDisposedAt] = useState<string>('')
  const [proceedsRial, setProceedsRial] = useState(0)
  const [note, setNote] = useState<string>('')
  const [confirmed, setConfirmed] = useState(false)

  const dispose = useDisposeAsset(assetId)

  // عایدی برای SCRAP/LOSS همیشه صفر — API هم همین را اعتبارسنجی می‌کند
  const proceeds = kind === 'SALE' ? proceedsRial : 0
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
            <Label className="text-xs text-muted-foreground">عایدی فروش ({unitLabel})</Label>
            <Input
              type="text"
              inputMode="numeric"
              dir="ltr"
              value={moneyInputValue(proceedsRial)}
              onChange={(e) => setProceedsRial(parseMoneyInput(e.target.value) ?? 0)}
              placeholder={`مبلغ به ${unitLabel}`}
            />
            {rialEquivalentHint(proceedsRial || null) && (
              <p className="text-xs text-muted-foreground leading-5">{rialEquivalentHint(proceedsRial || null)}</p>
            )}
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
            <span className="font-mono font-medium">{fmt(bookValue)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">عایدی</span>
            <span className="font-mono font-medium">{fmt(proceeds)}</span>
          </div>
          <div className="border-t border-border pt-2">
            {gainOrLoss > 0 ? (
              // 🔴 ق۱۰ پک فاز ۲۱ (کارت ۲۴): سود واگذاری درآمد غیرعملیاتی است — جداگانه
              // در بخش «درآمدها و هزینه‌های غیرعملیاتی» گزارش سود دوره نمایش داده
              // می‌شود، و جزء سود یا زیان خالص همان دوره است؛ هیچ ExpenseDoc ساخته
              // نمی‌شود. متن کارت ۱۱ (asset-detail.tsx → DisposalReadOnly) همین واقعیت
              // را می‌گوید؛ این‌جا توضیح ساده‌تری است تا یک رشته دقیقاً در یک فایل باشد.
              <Alert variant="warning" appearance="light">
                <AlertIcon>
                  <KeenIcon icon="information-2" />
                </AlertIcon>
                <AlertDescription className="space-y-1">
                  <div className="font-medium">
                    سود واگذاری: {fmt(gainOrLoss)}
                  </div>
                  <div className="text-xs">
                    این مبلغ به‌عنوان درآمد غیرعملیاتی در گزارش سود دورهٔ تاریخ واگذاری
                    جداگانه نمایش داده می‌شود و جزء سود یا زیان خالص همان دوره است.
                  </div>
                </AlertDescription>
              </Alert>
            ) : gainOrLoss < 0 ? (
              // 🔴 ق۱۰ پک فاز ۲۱ (کارت ۲۴): زیان واگذاری هم دیگر ExpenseDoc نمی‌سازد —
              // هزینهٔ غیرعملیاتی است، جداگانه در همان بخش گزارش نمایش داده می‌شود و
              // جزء سود یا زیان خالص همان دوره است (منبع یکتا: AssetDisposal.result).
              <Alert variant="destructive" appearance="light">
                <AlertIcon>
                  <KeenIcon icon="information-2" />
                </AlertIcon>
                <AlertDescription className="space-y-1">
                  <div className="font-medium">
                    زیان واگذاری: {fmt(Math.abs(gainOrLoss))}
                  </div>
                  <div className="text-xs">
                    این مبلغ به‌عنوان هزینهٔ غیرعملیاتی در گزارش سود دورهٔ تاریخ واگذاری
                    جداگانه نمایش داده می‌شود و جزء سود یا زیان خالص همان دوره است؛ هیچ
                    سند هزینهٔ جدایی ساخته نمی‌شود.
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
