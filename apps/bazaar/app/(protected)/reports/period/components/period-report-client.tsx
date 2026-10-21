// Source: apps/bazaar/app/(protected)/reports/page.tsx — الگوی picker + hook + skeleton
// فاز ۱۷ گام ۵ — گزارش سود دوره (کارت ۱۲).
// 🔴 هیچ mutation نیست — فقط خواندن (BRIEF ت۷). گارد نقش سمت سرور است (page.tsx).
'use client'

import { useMemo, useState } from 'react'
import { getJalaliYear } from '@atlas/persian-date'
import {
  Alert,
  AlertDescription,
  AlertIcon,
  AlertTitle,
  Card,
  Container,
  KeenIcon,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  Toolbar,
  ToolbarHeading,
  ToolbarTitle,
} from '@atlas/ui'
import { jalaliQuarterOf } from '@/lib/periods/jalali-quarter'
import { PeriodPlBreakdown } from '@/components/reports/period-pl-breakdown'
import type { PeriodReportMode } from '../hooks/use-period-report'
import { usePeriodReport } from '../hooks/use-period-report'

const JALALI_MONTH_NAMES = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
] as const

const QUARTER_LABELS: Record<number, string> = {
  1: 'فصل ۱ — فروردین تا خرداد',
  2: 'فصل ۲ — تیر تا شهریور',
  3: 'فصل ۳ — مهر تا آذر',
  4: 'فصل ۴ — دی تا اسفند',
}

/** پنج سال قبل + سال جاری + یک سال بعد — منطقی برای بایگانی */
function buildYearOptions(currentYear: number): number[] {
  const years: number[] = []
  for (let y = currentYear + 1; y >= currentYear - 5; y--) years.push(y)
  return years
}

export function PeriodReportClient() {
  const now = useMemo(() => new Date(), [])
  const currentYear = useMemo(() => getJalaliYear(now), [now])
  const currentQuarter = useMemo(() => jalaliQuarterOf(now).quarter, [now])

  const [year, setYear] = useState<number>(currentYear)
  const [mode, setMode] = useState<PeriodReportMode>('quarterly')
  const [quarter, setQuarter] = useState<number>(currentQuarter)
  const [month, setMonth] = useState<number>(1)

  const yearOptions = useMemo(() => buildYearOptions(currentYear), [currentYear])

  const { data, isLoading, isError, error } = usePeriodReport({
    jalaliYear: year,
    mode,
    quarter: mode === 'quarterly' ? quarter : undefined,
    month: mode === 'monthly' ? month : undefined,
  })

  const report = data?.data

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>گزارش سود دوره</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              سود دوره — میانگین موزون دوره‌ای، مبنای تقسیم سود (سند §۴-۳). برخلاف
              «سود ناخالص لحظه‌ای»ِ صفحهٔ فروش که روی آخرین قیمت خرید تقریب می‌زند،
              این عدد بر اساس موجودی واقعی ابتدا و انتهای دوره محاسبه می‌شود.
            </p>
          </ToolbarHeading>
        </Toolbar>
      </Container>

      <Container>
        <div className="space-y-5">
          {/* ── Picker ── */}
          <Card className="p-4 flex flex-wrap items-end gap-4">
            {/* انتخاب سال */}
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">سال</Label>
              <Select
                value={String(year)}
                onValueChange={(v) => setYear(parseInt(v, 10))}
              >
                <SelectTrigger className="w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {yearOptions.map((y) => (
                    <SelectItem key={y} value={String(y)}>
                      {y.toLocaleString('fa-IR')}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* فصلی / ماهانه */}
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">بازه</Label>
              <div className="flex items-center gap-1 rounded-md border border-border p-1">
                {(
                  [
                    { key: 'quarterly', label: 'فصلی' },
                    { key: 'monthly', label: 'ماهانه' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setMode(opt.key)}
                    className={`rounded px-3 py-1.5 text-sm transition-colors ${
                      mode === opt.key
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:bg-accent'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* انتخاب فصل — فقط در حالت فصلی */}
            {mode === 'quarterly' && (
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">فصل</Label>
                <Select
                  value={String(quarter)}
                  onValueChange={(v) => setQuarter(parseInt(v, 10))}
                >
                  <SelectTrigger className="w-52">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4].map((q) => (
                      <SelectItem key={q} value={String(q)}>
                        {QUARTER_LABELS[q]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* انتخاب ماه — فقط در حالت ماهانه */}
            {mode === 'monthly' && (
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">ماه</Label>
                <Select
                  value={String(month)}
                  onValueChange={(v) => setMonth(parseInt(v, 10))}
                >
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {JALALI_MONTH_NAMES.map((name, idx) => (
                      <SelectItem key={idx + 1} value={String(idx + 1)}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </Card>

          {/* ── محتوا ── */}
          {isError ? (
            <Card className="p-6 text-sm text-destructive">
              {error instanceof Error ? error.message : 'خطا در بارگذاری گزارش'}
            </Card>
          ) : isLoading && !report ? (
            <div className="space-y-4">
              <Skeleton className="h-10 w-full rounded-md" />
              <Skeleton className="h-64 w-full rounded-md" />
            </div>
          ) : report ? (
            <div className="space-y-4">
              {/* هشدار صدور مجدد اسناد — مستقل از کپشن استهلاک که درون period-pl-breakdown است (ق۱۰) */}
              {report.entriesReissueRequired && (
                <Alert variant="warning" appearance="light">
                  <AlertIcon>
                    <KeenIcon icon="information-2" />
                  </AlertIcon>
                  <AlertTitle>اسناد حسابداری نیاز به صدور مجدد دارند</AlertTitle>
                  <AlertDescription>
                    این دوره بازگشایی شده است؛ سند اختتامیهٔ این دوره و افتتاحیهٔ دورهٔ بعد
                    باید مجدد صادر شود — گام ۸ فاز ۲۴
                  </AlertDescription>
                </Alert>
              )}

              {/* ق۱۰: period-pl-breakdown را رندر می‌کنیم — کپشن استهلاک و badge computed
                   درونِ آن کامپوننت است؛ این‌جا کپی نمی‌شود.
                   فاز ۲۱ کارت ۱۳: این صفحه شناسهٔ دوره ندارد (گزارش عمومی سال/فصل/ماه،
                   نه یک AccountingPeriod مشخص) پس preflight صدا نمی‌شود — `coverage`
                   فقط از همان دو فیلدی ساخته می‌شود که کارت ۰۹ در همین پاسخ منتشر کرده؛
                   فهرست ماه‌های جامانده (missingMonthsMessage) این‌جا در دسترس نیست. */}
              {/* فاز ۲۱ کارت ۳۳ (ق۱۲ بند ۵) — approval از همان report (کارت ۳۲).
                   live (quarter/month بدون دورهٔ بسته) همیشه null است — بدون نمایش دکمه
                   یا قید تأیید؛ این صفحه فقط داده را پاس می‌دهد، هیچ دکمه‌ای نمی‌سازد. */}
              <PeriodPlBreakdown
                data={report}
                coverage={{
                  status: report.depreciationCoverage,
                  depreciationExpense: report.depreciationExpense,
                  approval: report.depreciationApproval,
                  // فاز ۲۱ کارت ۴۳ (OQ-6 = ب) — مستقیم از همان report (کارت ۰۹/۳۶).
                  noneSubject: report.depreciationNoneSubject,
                  assetCount: report.depreciationAssetCount,
                }}
              />

              {/* distributions: null برای live — هیچ‌چیز رندر نمی‌شود (کارت ۱۲ spec).
                   حتی برای snapshot هم توزیع‌نشده منتشر نمی‌شود — فقط عملیات توزیع صفحهٔ مربوط. */}
            </div>
          ) : null}
        </div>
      </Container>
    </>
  )
}
