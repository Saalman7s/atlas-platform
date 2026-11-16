// Source: apps/bazaar/app/(protected)/inventory/discrepancies/components/resolution-sheet.tsx
//   (برگهٔ کناری که یک عملیات نام‌دار را اجرا می‌کند و نتیجه‌اش را نشان می‌دهد)
// فاز ۲۷ کارت ۲۴ (Q34=الف) — تقسیم پارتی «نامعلوم (اولیه)».
//
// 🔴 این برگه **هیچ منطق تقسیمی ندارد**. نقطهٔ پایانی تقسیم مال کارت ۲۲ است
// (صفحهٔ شمارش انبار؛ Q34: «تقسیم بعدی با صفحهٔ شمارش») و متن کارت ۲۴ صریح است
// که این کارت فقط آن را «رندر می‌کند و دوباره پیاده‌سازی نمی‌کند». تا وقتی آدرس
// آن نقطهٔ پایانی در `types.ts` برابر `null` است، دکمهٔ ثبت **غیرفعال** می‌ماند و
// دلیلش فارسی نوشته می‌شود — fail-closed، نه POST به یک آدرس حدسی.
//
// چه چیزی عمداً از قطعهٔ تم نیامد: محاسبهٔ سمت کلاینت «مانده پس از تقسیم» به عنوان
// یک عدد معتبر. جمع قبل/بعد **از پاسخ سرور** خوانده می‌شود، نه از حساب این فرم؛
// دو منبع برای یک عدد، همان‌جایی است که فهرست و انبار از هم جدا می‌شوند.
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
} from '@atlas/ui'
import { formatItemQty } from '@/lib/units/format-item-qty'
import { useSplitUnknownBatch } from '../hooks/use-batches'
import {
  UNKNOWN_BATCH_SPLIT_ENDPOINT,
  type ProductBatchRow,
  type SplitLineDraft,
} from '../types'

interface Props {
  batch: ProductBatchRow | null
  unitCode: string | null
  unit: string | null
  onClose: () => void
}

const EMPTY_LINE: SplitLineDraft = { batchNo: '', producedAt: null, expiresAt: null, qty: null }

/**
 * فرم با `key={batch.id}` از نو mount می‌شود، به جای این‌که یک `useEffect` حالتش را
 * ریست کند. تفاوتش فقط سبک نیست: ریست در effect یعنی برای یک فریم، ردیف‌های پارتی
 * *قبلی* روی پارتی *جدید* دیده می‌شوند — روی فرمی که عدد مقدار دارد، همان یک فریم
 * کافی است که اپراتور رقم اشتباه ببیند. (eslint هم همین را می‌گیرد:
 * `react-hooks/set-state-in-effect`.)
 */
export function SplitUnknownBatchSheet({ batch, unitCode, unit, onClose }: Props) {
  if (!batch) return null
  return (
    <SplitSheetForm key={batch.id} batch={batch} unitCode={unitCode} unit={unit} onClose={onClose} />
  )
}

function SplitSheetForm({
  batch,
  unitCode,
  unit,
  onClose,
}: Props & { batch: ProductBatchRow }) {
  const [lines, setLines] = useState<SplitLineDraft[]>([{ ...EMPTY_LINE }])
  const split = useSplitUnknownBatch()

  const fmt = (q: number) => formatItemQty(q, unitCode, unit)
  const assigned = lines.reduce((sum, l) => sum + (l.qty ?? 0), 0)
  const remaining = batch.qty - assigned
  const enabled = Boolean(UNKNOWN_BATCH_SPLIT_ENDPOINT)
  const valid =
    enabled &&
    lines.length > 0 &&
    lines.every((l) => l.batchNo.trim().length > 0 && (l.qty ?? 0) > 0) &&
    remaining >= 0

  const update = (i: number, patch: Partial<SplitLineDraft>) =>
    setLines((prev) => prev.map((l, idx) => (idx === i ? { ...l, ...patch } : l)))

  const result = split.data?.data

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>تقسیم پارتی نامعلوم</SheetTitle>
        </SheetHeader>

        <SheetBody className="space-y-4">
          <div className="rounded-md border p-3 text-sm space-y-1">
            <div className="flex justify-between">
              <span className="text-muted-foreground">پارتی</span>
              <span className="font-mono text-xs">{batch.batchNo}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">مانده پیش از تقسیم</span>
              <span className="font-mono">{fmt(batch.qty)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">تقسیم‌نشده</span>
              <span className={`font-mono ${remaining < 0 ? 'text-destructive' : ''}`}>
                {fmt(remaining)}
              </span>
            </div>
          </div>

          {!enabled && (
            <Alert variant="warning" appearance="light">
              <AlertIcon>
                <KeenIcon icon="information-2" />
              </AlertIcon>
              <AlertDescription>
                تقسیم پارتی نامعلوم هنوز در این نسخه فعال نشده است. این کار از صفحهٔ
                «شمارش انبار» انجام می‌شود و تا فعال‌شدنش، پارتی نامعلوم به همین شکل
                در صندوق اول از همه مصرف می‌شود.
              </AlertDescription>
            </Alert>
          )}

          {lines.map((line, i) => (
            <div key={i} className="rounded-md border p-3 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">پارتی {(i + 1).toLocaleString('fa-IR')}</span>
                {lines.length > 1 && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setLines((prev) => prev.filter((_, idx) => idx !== i))}
                  >
                    حذف
                  </Button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor={`split-no-${i}`}>شمارهٔ پارتی</Label>
                  <Input
                    id={`split-no-${i}`}
                    value={line.batchNo}
                    disabled={!enabled}
                    onChange={(e) => update(i, { batchNo: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`split-qty-${i}`}>مقدار</Label>
                  <Input
                    id={`split-qty-${i}`}
                    type="number"
                    inputMode="numeric"
                    value={line.qty ?? ''}
                    disabled={!enabled}
                    onChange={(e) =>
                      update(i, { qty: e.target.value === '' ? null : Number(e.target.value) })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>تاریخ تولید</Label>
                  <JalaliDatePicker
                    value={line.producedAt ?? undefined}
                    onChange={(v: string) => update(i, { producedAt: v || null })}
                    disabled={!enabled}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>تاریخ انقضا</Label>
                  <JalaliDatePicker
                    value={line.expiresAt ?? undefined}
                    onChange={(v: string) => update(i, { expiresAt: v || null })}
                    disabled={!enabled}
                  />
                </div>
              </div>
            </div>
          ))}

          <Button
            variant="outline"
            size="sm"
            disabled={!enabled}
            onClick={() => setLines((prev) => [...prev, { ...EMPTY_LINE }])}
          >
            <KeenIcon icon="plus-squared" className="size-4" />
            پارتی دیگر
          </Button>

          {/* جمع قبل/بعد — هرچه سرور برگردانده، نه حساب دوبارهٔ این فرم */}
          {result && (
            <div className="rounded-md border p-3 text-sm space-y-1">
              {typeof result.totalBefore === 'number' && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">جمع پیش از تقسیم</span>
                  <span className="font-mono">{fmt(result.totalBefore)}</span>
                </div>
              )}
              {typeof result.totalAfter === 'number' && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">جمع پس از تقسیم</span>
                  <span className="font-mono">{fmt(result.totalAfter)}</span>
                </div>
              )}
              {typeof result.createdBatchCount === 'number' && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">پارتی ساخته‌شده</span>
                  <span className="font-mono">
                    {result.createdBatchCount.toLocaleString('fa-IR')}
                  </span>
                </div>
              )}
            </div>
          )}
        </SheetBody>

        <SheetFooter>
          <Button variant="outline" onClick={onClose}>
            انصراف
          </Button>
          <Button
            disabled={!valid || split.isPending}
            onClick={() => split.mutate({ batchId: batch.id, lines })}
          >
            ثبت تقسیم
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
