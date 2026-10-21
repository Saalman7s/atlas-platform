// Source: apps/bazaar/app/(protected)/periods/[id]/components/valuation-snapshot-sheet.tsx
// (الگوی GET پیش‌نمایش → رندر خطوط → POST ثبت، با نگاشت ۴۰۹).
// فاز ۲۱ کارت ۱۲ — صفحهٔ اجرای استهلاک ماهانه.
'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { getJalaliMonth, getJalaliYear } from '@atlas/persian-date'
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
  Container,
  KeenIcon,
  Label,
  ScrollArea,
  ScrollBar,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Toolbar,
  ToolbarHeading,
  ToolbarTitle,
} from '@atlas/ui'
import { formatToman } from '@/app/(protected)/products/lib/format'
import { DepreciationCommitError, useDepreciationPreview, useRunDepreciation } from '../hooks/use-depreciation'

// ── ثوابت ─────────────────────────────────────────────────────────────────

const JALALI_MONTH_NAMES = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
] as const

/** پنج سال قبل + سال جاری + یک سال بعد — منطقی برای بایگانی */
function buildYearOptions(currentYear: number): number[] {
  const years: number[] = []
  for (let y = currentYear + 1; y >= currentYear - 5; y--) years.push(y)
  return years
}

/**
 * ماه جلالی گذشته (کامل‌شده) — پیش‌فرض picker.
 * 🔴 از getJalaliYear/getJalaliMonth که timeZone: 'Asia/Tehran' دارند استفاده می‌کند —
 * هرگز تبدیل UTC برای تاریخ تقویمی — AGENTS.md بند تهران +۰۳:۳۰.
 */
function previousJalaliMonth(now: Date): { year: number; month: number } {
  const y = getJalaliYear(now)
  const m = getJalaliMonth(now)
  if (m === 1) return { year: y - 1, month: 12 }
  return { year: y, month: m - 1 }
}

// ── نوع اجراهای اخیر (از server component) ──────────────────────────────────

export interface RecentRunRow {
  id: string
  jalaliYear: number
  jalaliMonth: number
  totalAmount: number
  /** تاریخ از قبل سمت سرور به جلالی تبدیل شده — رشتهٔ آمادهٔ نمایش */
  createdAt: string
  createdByName: string | null
}

interface Props {
  recentRuns: RecentRunRow[]
}

// ── کامپوننت اصلی ────────────────────────────────────────────────────────────

export function DepreciationRunPage({ recentRuns }: Props) {
  const router = useRouter()

  const now = useMemo(() => new Date(), [])
  const currentYear = useMemo(() => getJalaliYear(now), [now])
  const defaultMonth = useMemo(() => previousJalaliMonth(now), [now])
  const yearOptions = useMemo(() => buildYearOptions(currentYear), [currentYear])

  const [year, setYear] = useState<number>(defaultMonth.year)
  const [month, setMonth] = useState<number>(defaultMonth.month)

  // خطای دورهٔ بسته — نمایش توضیح ویژه با لینک به /periods
  const [closedPeriodMessage, setClosedPeriodMessage] = useState<string | null>(null)

  // آیا ماه انتخاب‌شده قبلاً اجرا شده؟ (از لیست اجراهای اخیر)
  const alreadyRun = useMemo(
    () => recentRuns.find((r) => r.jalaliYear === year && r.jalaliMonth === month),
    [recentRuns, year, month],
  )

  const preview = useDepreciationPreview(year, month)
  const commit = useRunDepreciation()

  const previewData = preview.data?.data

  // ── تغییر ماه/سال ────────────────────────────────────────────────────────

  function handleYearChange(v: string) {
    setYear(parseInt(v, 10))
    setClosedPeriodMessage(null)
  }

  function handleMonthChange(v: string) {
    setMonth(parseInt(v, 10))
    setClosedPeriodMessage(null)
  }

  // ── ثبت اجرا ─────────────────────────────────────────────────────────────

  async function handleCommit() {
    setClosedPeriodMessage(null)
    try {
      const result = await commit.mutateAsync({ jalaliYear: year, jalaliMonth: month })
      toast.success(
        `استهلاک ${JALALI_MONTH_NAMES[month - 1]} ${year.toLocaleString('fa-IR')} ثبت شد — ${formatToman(result.totalAmount)}`,
      )
      router.refresh()
    } catch (err: unknown) {
      if (err instanceof DepreciationCommitError) {
        if (err.kind === 'CLOSED_PERIOD') {
          setClosedPeriodMessage(err.message)
          return
        }
        if (err.kind === 'ALREADY_RUN') {
          toast.error('این ماه قبلاً اجرا شده — صفحه را تازه‌کنید')
          router.refresh()
          return
        }
      }
      toast.error(err instanceof Error ? err.message : 'خطای نامشخص')
    }
  }

  const monthLabel = `${JALALI_MONTH_NAMES[month - 1]} ${year.toLocaleString('fa-IR')}`

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>اجرای استهلاک ماهانه</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              پیش‌نمایش و ثبت هزینهٔ استهلاک دارایی‌های ثابت برای یک ماه جلالی.
              هر ماه فقط یک بار اجرا می‌شود؛ نتیجه به‌صورت سند هزینهٔ دوره ثبت می‌شود.
            </p>
          </ToolbarHeading>
        </Toolbar>
      </Container>

      <Container>
        <div className="space-y-6">
          {/* ── Picker ── */}
          <Card>
            <CardContent className="pt-5">
              <div className="flex flex-wrap items-end gap-4">
                {/* انتخاب سال */}
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">سال جلالی</Label>
                  <Select value={String(year)} onValueChange={handleYearChange}>
                    <SelectTrigger className="w-32">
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

                {/* انتخاب ماه */}
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">ماه جلالی</Label>
                  <Select value={String(month)} onValueChange={handleMonthChange}>
                    <SelectTrigger className="w-36">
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
              </div>
            </CardContent>
          </Card>

          {/* ── خطای دورهٔ بسته — توضیح ویژه با لینک ── */}
          {closedPeriodMessage && (
            <Alert variant="destructive" appearance="light">
              <AlertIcon>
                <KeenIcon icon="lock" />
              </AlertIcon>
              <AlertTitle>دورهٔ مالی بسته است</AlertTitle>
              <AlertDescription className="space-y-2">
                <p>{closedPeriodMessage}</p>
                <p>
                  برای اجرای استهلاک این ماه، ابتدا باید{' '}
                  <Link href="/periods" className="underline font-medium">
                    دورهٔ مربوطه را بازگشایی کنید
                  </Link>
                  {' '}و سپس دوباره تلاش کنید.
                </p>
              </AlertDescription>
            </Alert>
          )}

          {/* ── حالت: ماه قبلاً اجرا شده ── */}
          {alreadyRun ? (
            <Card>
              <CardContent className="pt-5">
                <div className="flex flex-wrap items-center gap-3">
                  <Badge variant="success" appearance="light">
                    <KeenIcon icon="check-circle" className="me-1.5 h-3.5 w-3.5" />
                    اجرا شده
                  </Badge>
                  <span className="text-sm text-foreground font-medium">
                    {monthLabel}
                  </span>
                  <span className="text-sm text-muted-foreground">—</span>
                  <span className="font-mono text-sm font-semibold">
                    {formatToman(alreadyRun.totalAmount)}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {alreadyRun.createdAt}
                    {alreadyRun.createdByName ? ` — ${alreadyRun.createdByName}` : ''}
                  </span>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                  این ماه قبلاً اجرای استهلاک دارد. برای مشاهدهٔ جزئیات از لیست اجراهای اخیر زیر استفاده کنید.
                </p>
              </CardContent>
            </Card>
          ) : (
            <>
              {/* ── پیش‌نمایش جدول خطوط ── */}
              {preview.isLoading ? (
                <Skeleton className="h-48 w-full rounded-md" />
              ) : preview.isError ? (
                <Alert variant="destructive" appearance="light">
                  <AlertIcon>
                    <KeenIcon icon="information-2" />
                  </AlertIcon>
                  <AlertTitle>خطا در محاسبهٔ پیش‌نمایش</AlertTitle>
                  <AlertDescription>
                    {(preview.error as Error)?.message ?? 'خطای نامشخص'}
                  </AlertDescription>
                </Alert>
              ) : previewData ? (
                <>
                  {/* ── یادآوری دارایی‌های «نه مشمول استهلاک» — ق۱۳ بند ۴ ── */}
                  {/* رندر می‌شود هم کنار جدول پیش‌نمایش و هم کنار کارت «هیچ دارایی‌ای نیست»  */}
                  {/* اجرا را نمی‌بندد؛ هیچ دکمه‌ای را disable نمی‌کند. کارت ۳۹. */}
                  {previewData.notInServiceCount > 0 && (
                    <Alert variant="warning" appearance="light">
                      <AlertIcon>
                        <KeenIcon icon="warning" />
                      </AlertIcon>
                      <AlertTitle>
                        {previewData.notInServiceCount.toLocaleString('fa-IR')} دارایی فعال تاریخ آمادهٔ بهره‌برداری ندارد
                      </AlertTitle>
                      <AlertDescription>
                        <p>این دارایی‌ها در هیچ ماهی استهلاک نمی‌گیرند تا مدیر تاریخ آمادهٔ بهره‌برداری‌شان را ثبت کند</p>
                        <ul className="mt-1 space-y-0.5">
                          {previewData.notInService.map((asset) => (
                            <li key={asset.id}>
                              <Link href={`/assets/${asset.id}`} className="underline font-medium">
                                {asset.name}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </AlertDescription>
                    </Alert>
                  )}

                  {/* حالت خاص: دارایی فعالی وجود ندارد */}
                  {previewData.count === 0 ? (
                    <Card>
                      <CardContent className="pt-5 flex flex-col items-center gap-3 py-10">
                        <KeenIcon icon="archive" className="h-10 w-10 text-muted-foreground" />
                        <p className="text-sm text-muted-foreground text-center">
                          هیچ دارایی فعالی با استهلاک غیرصفر در این ماه وجود ندارد.
                        </p>
                        <Link href="/assets">
                          <Button variant="outline" size="sm">
                            رفتن به دفتر دارایی ثابت
                          </Button>
                        </Link>
                      </CardContent>
                    </Card>
                  ) : (
                    <>
                      {/* خلاصهٔ جمع + دکمهٔ ثبت */}
                      <Card>
                        <CardContent className="pt-5">
                          <div className="flex flex-wrap items-center justify-between gap-4">
                            <div className="space-y-1">
                              <p className="text-xs text-muted-foreground">
                                استهلاک {monthLabel} — {previewData.count.toLocaleString('fa-IR')} دارایی
                              </p>
                              <p className="font-mono text-lg font-bold text-foreground">
                                {formatToman(previewData.totalAmount)}
                              </p>
                            </div>
                            <Button
                              variant="primary"
                              disabled={commit.isPending}
                              onClick={handleCommit}
                            >
                              {commit.isPending
                                ? 'در حال ثبت...'
                                : `ثبت یک سند هزینهٔ دوره به مبلغ ${formatToman(previewData.totalAmount)}`}
                            </Button>
                          </div>
                        </CardContent>
                      </Card>

                      {/* جدول خطوط */}
                      <Card>
                        <CardHeader>
                          <CardHeading>
                            <span>خطوط استهلاک — {monthLabel}</span>
                          </CardHeading>
                        </CardHeader>
                        <CardContent className="pb-5">
                          <ScrollArea>
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>دارایی</TableHead>
                                  <TableHead>ارزش دفتری ابتدا</TableHead>
                                  <TableHead>استهلاک این ماه</TableHead>
                                  <TableHead>ارزش دفتری پایان</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {previewData.lines.map((line) => (
                                  <TableRow key={line.assetId}>
                                    <TableCell className="text-sm">{line.assetName}</TableCell>
                                    <TableCell className="font-mono text-sm">
                                      {formatToman(line.openingBookValue)}
                                    </TableCell>
                                    <TableCell className="font-mono text-sm font-semibold text-destructive">
                                      {formatToman(line.amount)}
                                    </TableCell>
                                    <TableCell className="font-mono text-sm">
                                      {formatToman(line.closingBookValue)}
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                            <ScrollBar orientation="horizontal" />
                          </ScrollArea>
                          {/* ردیف جمع */}
                          <div className="mt-3 flex justify-end border-t border-border pt-3 pe-4">
                            <span className="text-xs text-muted-foreground me-3">جمع کل:</span>
                            <span className="font-mono text-sm font-bold">
                              {formatToman(previewData.totalAmount)}
                            </span>
                          </div>
                        </CardContent>
                      </Card>
                    </>
                  )}
                </>
              ) : null}
            </>
          )}

          {/* ── لیست اجراهای اخیر ── */}
          <RecentRunsTable recentRuns={recentRuns} />
        </div>
      </Container>
    </>
  )
}

// ── جدول اجراهای اخیر ──────────────────────────────────────────────────────

function RecentRunsTable({ recentRuns }: { recentRuns: RecentRunRow[] }) {
  return (
    <Card>
      <CardHeader>
        <CardHeading className="flex flex-col gap-1">
          <span>اجراهای اخیر</span>
          <span className="text-xs font-normal text-muted-foreground">
            آخرین اجراهای استهلاک ماهانهٔ این سازمان
          </span>
        </CardHeading>
      </CardHeader>
      <CardContent className="pb-5">
        {recentRuns.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            هیچ اجرایی ثبت نشده است.
          </p>
        ) : (
          <ScrollArea>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ماه</TableHead>
                  <TableHead>مبلغ کل</TableHead>
                  <TableHead>ثبت‌کننده</TableHead>
                  <TableHead>تاریخ ثبت</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentRuns.map((run) => (
                  <TableRow key={run.id}>
                    <TableCell className="text-sm">
                      {JALALI_MONTH_NAMES[run.jalaliMonth - 1]} {run.jalaliYear.toLocaleString('fa-IR')}
                    </TableCell>
                    <TableCell className="font-mono text-sm font-semibold">
                      {formatToman(run.totalAmount)}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {run.createdByName ?? '—'}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {/* createdAt از قبل سمت سرور به جلالی تبدیل شده — page.tsx */}
                      {run.createdAt}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  )
}
