// Source: apps/bazaar/app/(protected)/inventory/discrepancies/components/resolution-sheet.tsx
//   (برگهٔ کناری که یک عملیات نام‌دار را اجرا می‌کند و نتیجه‌اش را نشان می‌دهد)
// فاز ۲۷ کارت ۲۴ (Q34=الف) — تقسیم پارتی «نامعلوم (اولیه)».
//
// 🔴 این برگه **هیچ منطق تقسیمی ندارد**. تقسیم یک عملیات نام‌دار کارت ۲۲ است
// (`POST /api/inventory/count/split-unknown-batch`، دو `applyStockMove` در یک
// تراکنش، با محافظ دورهٔ بسته) و متن کارت ۲۴ صریح است که این کارت فقط آن را
// «رندر می‌کند و دوباره پیاده‌سازی نمی‌کند». فرم عیناً همان چهار فیلدِ
// `splitBodySchema` آن مسیر را می‌گیرد — یک تقسیم در هر بار، نه چند ردیف، چون
// نقطهٔ پایانی همین را می‌پذیرد.
//
// چه چیزی عمداً از قطعهٔ تم نیامد: محاسبهٔ سمت کلاینت «مانده پس از تقسیم» به عنوان
// نتیجهٔ معتبر. مانده‌ها **از پاسخ سرور** خوانده می‌شوند (`unknownBatchQtyAfter`،
// `newBatchQtyAfter`)؛ عددی که این فرم خودش حساب کند، یک منبع حقیقت رقیب است و
// اولین جایی است که صفحه و انبار از هم جدا می‌شوند. تا رسیدن پاسخ، عدد پیش‌بینی
// فقط به عنوان «باقی‌مانده» و با برچسب روشن دیده می‌شود، نه به عنوان نتیجه.
'use client'

import { useState } from 'react'
import { JalaliDatePicker } from '@atlas/persian-date'
import {
  Alert,
  AlertDescription,
  AlertIcon,
  Button,
  Input,
  KeenIcon,
  Label,
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  Textarea,
} from '@atlas/ui'
import { formatItemQty } from '@/lib/units/format-item-qty'
import { useSplitUnknownBatch } from '../hooks/use-batches'
import type { ProductBatchRow } from '../types'

interface Props {
  productId: string
  batch: ProductBatchRow | null
  unitCode: string | null
  unit: string | null
  onClose: () => void
}

/**
 * فرم با `key={batch.id}` از نو mount می‌شود، به جای این‌که یک `useEffect` حالتش را
 * ریست کند. تفاوتش فقط سبک نیست: ریست در effect یعنی برای یک فریم، مقدارِ پارتی
 * *قبلی* روی پارتی *جدید* دیده می‌شود — روی فرمی که عدد مقدار دارد، همان یک فریم
 * کافی است که اپراتور رقم اشتباه ببیند. (eslint هم همین را می‌گیرد:
 * `react-hooks/set-state-in-effect`.)
 */
export function SplitUnknownBatchSheet({ productId, batch, unitCode, unit, onClose }: Props) {
  if (!batch) return null
  return (
    <SplitSheetForm
      key={batch.id}
      productId={productId}
      batch={batch}
      unitCode={unitCode}
      unit={unit}
      onClose={onClose}
    />
  )
}

function SplitSheetForm({
  productId,
  batch,
  unitCode,
  unit,
  onClose,
}: Props & { batch: ProductBatchRow }) {
  const [newBatchNo, setNewBatchNo] = useState('')
  const [splitQty, setSplitQty] = useState<number | null>(null)
  const [newExpiresAt, setNewExpiresAt] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const split = useSplitUnknownBatch()

  const fmt = (q: number) => formatItemQty(q, unitCode, unit)
  const qty = splitQty ?? 0
  const result = split.data?.data

  // اعتبارسنجی فقط برای غیرفعال‌کردن دکمه و جلوگیری از رفت‌وبرگشت بی‌فایده؛
  // قاعدهٔ واقعی سمت سرور است و پیامش هم از همان‌جا می‌آید.
  const valid =
    newBatchNo.trim().length > 0 && note.trim().length > 0 && qty > 0 && qty <= batch.qty

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>تقسیم پارتی نامعلوم</SheetTitle>
        </SheetHeader>

        <SheetBody className="space-y-4">
          <p className="text-sm text-muted-foreground">
            بخشی از موجودی پارتی «نامعلوم (اولیه)» به یک پارتی تازه با شماره و تاریخ
            انقضای واقعی منتقل می‌شود. موجودی کل کالا تغییر نمی‌کند.
          </p>

          <div className="rounded-md border p-3 text-sm space-y-1">
            <div className="flex justify-between">
              <span className="text-muted-foreground">پارتی نامعلوم</span>
              <span className="font-mono text-xs">{batch.batchNo}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">مانده پیش از تقسیم</span>
              <span className="font-mono">{fmt(batch.qty)}</span>
            </div>
            {!result && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">باقی‌مانده (پیش‌بینی)</span>
                <span className={`font-mono ${batch.qty - qty < 0 ? 'text-destructive' : ''}`}>
                  {fmt(batch.qty - qty)}
                </span>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="split-batch-no">شمارهٔ پارتی تازه</Label>
            <Input
              id="split-batch-no"
              value={newBatchNo}
              onChange={(e) => setNewBatchNo(e.target.value)}
              placeholder="شمارهٔ روی جعبه"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="split-qty">مقدار</Label>
            <Input
              id="split-qty"
              type="number"
              inputMode="numeric"
              value={splitQty ?? ''}
              onChange={(e) => setSplitQty(e.target.value === '' ? null : Number(e.target.value))}
            />
          </div>

          <div className="space-y-1.5">
            <Label>تاریخ انقضای پارتی تازه (اختیاری)</Label>
            <JalaliDatePicker
              value={newExpiresAt ?? undefined}
              onChange={(v: string) => setNewExpiresAt(v || null)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="split-note">توضیح</Label>
            <Textarea
              id="split-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="چرا و از کجا معلوم شد این بخش به کدام پارتی تعلق دارد"
              rows={2}
            />
          </div>

          {/* جمع قبل/بعد — هرچه سرور برگردانده، نه حساب دوبارهٔ این فرم */}
          {result && (
            <div className="rounded-md border p-3 text-sm space-y-1">
              <div className="flex justify-between">
                <span className="text-muted-foreground">منتقل‌شده</span>
                <span className="font-mono">{fmt(result.splitQty)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">مانده پارتی نامعلوم</span>
                <span className="font-mono">{fmt(result.unknownBatchQtyAfter)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">مانده پارتی تازه</span>
                <span className="font-mono">{fmt(result.newBatchQtyAfter)}</span>
              </div>
              <Alert variant="success" appearance="light">
                <AlertIcon>
                  <KeenIcon icon="check-circle" />
                </AlertIcon>
                <AlertDescription>
                  جمع موجودی کالا تغییر نکرد: {fmt(result.unknownBatchQtyAfter + result.newBatchQtyAfter)}{' '}
                  همان {fmt(batch.qty)} پیش از تقسیم است.
                </AlertDescription>
              </Alert>
            </div>
          )}
        </SheetBody>

        <SheetFooter>
          <Button variant="outline" onClick={onClose}>
            {result ? 'بستن' : 'انصراف'}
          </Button>
          <Button
            disabled={!valid || split.isPending || Boolean(result)}
            onClick={() =>
              split.mutate({
                productId,
                splitQty: qty,
                newBatchNo: newBatchNo.trim(),
                newExpiresAt,
                note: note.trim(),
              })
            }
          >
            ثبت تقسیم
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
