// فاز ۲۱ — سیشیت تاریخ آمادهٔ بهره‌برداری (کارت ۳۸، ق۱۳).
//
// Source چیدمان Sheet + mutation wiring:
//   apps/bazaar/app/(protected)/assets/[id]/components/disposal-sheet.tsx
//
// 🔴 ق۱۳ بند ۲: تاریخ می‌تواند گذشته باشد؛ روز ذخیره نمی‌شود — موتور ماه‌شمار است.
// 🔴 OQ-2 = ب: تاریخ داخل دورهٔ بسته مجاز است ولی فرم ماه‌های غیرقابل‌اجرا را اسم می‌برد.
// 🔴 هرگز toISOString() روی تاریخ تقویمی (AGENTS.md؛ باگ فاز ۲۴).
//
// الگوی import کراس‌فیچر: depreciation-run-page.tsx از products/lib/format وارد می‌کند.
'use client'

import { useMemo, useState } from 'react'
import { JalaliDatePicker, getJalaliMonth, getJalaliYear } from '@atlas/persian-date'
import {
  Alert,
  AlertDescription,
  AlertIcon,
  Button,
  KeenIcon,
  Label,
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@atlas/ui'
import { unpostableMonths } from '@/lib/assets/unpostable-months'
import { usePeriodList } from '@/app/(protected)/periods/hooks/use-periods'
import { useSetAssetInService } from '../hooks/use-asset-detail'

// عیناً همین آرایه در run-depreciation.ts و collect-period-inputs.ts — روی purpose صریح است
const JALALI_MONTH_NAMES = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
] as const

interface Props {
  assetId: string
  assetName: string
  /** acquiredAt از دارایی — برای نمایش راهنما */
  acquiredAt: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function InServiceSheet({ assetId, assetName, acquiredAt, open, onOpenChange }: Props) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>تاریخ آمادهٔ بهره‌برداری</SheetTitle>
        </SheetHeader>
        {open && (
          <InServiceSheetBody
            assetId={assetId}
            assetName={assetName}
            acquiredAt={acquiredAt}
            onDone={() => onOpenChange(false)}
          />
        )}
      </SheetContent>
    </Sheet>
  )
}

function InServiceSheetBody({
  assetId,
  assetName,
  acquiredAt,
  onDone,
}: {
  assetId: string
  assetName: string
  acquiredAt: string
  onDone: () => void
}) {
  const [dateStr, setDateStr] = useState<string>('')
  const setInService = useSetAssetInService(assetId)

  // دوره‌های بستهٔ مالی — فقط برای هشدار OQ-2=ب
  const periodsQuery = usePeriodList()
  const closedQuarters = useMemo(() => {
    const items = periodsQuery.data?.data.items ?? []
    return items
      .filter((p) => p.status === 'CLOSED')
      .map((p) => ({ jalaliYear: p.jalaliYear, quarter: p.quarter }))
  }, [periodsQuery.data])

  // استخراج ماه جلالی از تاریخ انتخاب‌شده — بدون toISOString
  const derived = useMemo(() => {
    if (!dateStr) return null
    try {
      // JalaliDatePicker یک رشتهٔ YYYY-MM-DD برمی‌گرداند.
      // با T12:00:00 می‌خوانیم تا UTC offset تاریخ را عوض نکند.
      const d = new Date(`${dateStr}T12:00:00`)
      const jalaliYear = getJalaliYear(d)
      const jalaliMonth = getJalaliMonth(d)
      return { jalaliYear, jalaliMonth }
    } catch {
      return null
    }
  }, [dateStr])

  // ماه‌های غیرقابل‌اجرا (OQ-2=ب)
  const blockedMonths = useMemo(() => {
    if (!derived) return []
    return unpostableMonths(derived, closedQuarters)
  }, [derived, closedQuarters])

  const isValid = derived != null && !setInService.isPending

  async function handleSubmit() {
    if (!isValid || !derived) return
    await setInService.mutateAsync(derived)
    onDone()
  }

  return (
    <>
      <SheetBody className="space-y-5">
        {/* نام دارایی */}
        <div className="rounded-md border border-border bg-muted/30 p-3">
          <span className="text-xs text-muted-foreground block mb-1">دارایی</span>
          <span className="text-sm font-medium">{assetName}</span>
        </div>

        {/* انتخاب تاریخ */}
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">
            تاریخ آمادهٔ بهره‌برداری
          </Label>
          <JalaliDatePicker value={dateStr} onChange={setDateStr} />
          <p className="text-xs text-muted-foreground leading-5">
            تاریخ اکتساب: {acquiredAt.slice(0, 10)} — تاریخ آمادهٔ بهره‌برداری نباید قبل از ماه اکتساب باشد.
          </p>
        </div>

        {/* نمایش ماه شروع استهلاک */}
        {derived && (
          <div className="rounded-md border border-border bg-muted/30 p-3">
            <span className="text-xs text-muted-foreground block mb-1">نتیجه</span>
            <span className="text-sm">
              استهلاک از{' '}
              <span className="font-medium">
                {JALALI_MONTH_NAMES[derived.jalaliMonth - 1]} {derived.jalaliYear.toLocaleString('fa-IR')}
              </span>{' '}
              آغاز می‌شود — این ماه کامل حساب می‌شود.
            </span>
          </div>
        )}

        {/* هشدار ماه‌های داخل دورهٔ بسته — OQ-2=ب */}
        {blockedMonths.length > 0 && (
          <Alert variant="warning" appearance="light">
            <AlertIcon>
              <KeenIcon icon="information-2" />
            </AlertIcon>
            <AlertDescription className="space-y-1">
              <div className="font-medium">ماه‌های غیرقابل‌اجرا</div>
              <div className="text-xs">
                این ماه‌ها داخل دورهٔ بستهٔ مالی‌اند و استهلاکشان هرگز ثبت نمی‌شود:{' '}
                {blockedMonths
                  .map((m) => `${JALALI_MONTH_NAMES[m.jalaliMonth - 1]} ${m.jalaliYear.toLocaleString('fa-IR')}`)
                  .join('، ')}
              </div>
            </AlertDescription>
          </Alert>
        )}
      </SheetBody>

      <SheetFooter>
        <Button variant="outline" onClick={onDone} disabled={setInService.isPending}>
          انصراف
        </Button>
        <Button
          variant="primary"
          disabled={!isValid}
          onClick={handleSubmit}
        >
          {setInService.isPending ? 'در حال ثبت...' : 'ثبت تاریخ'}
        </Button>
      </SheetFooter>
    </>
  )
}
