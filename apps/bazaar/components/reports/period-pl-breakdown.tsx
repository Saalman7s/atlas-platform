// فاز ۱۷ گام ۵ — بلوک مشترک «سود دوره» (docs/bazaar/features/purchasing-costing-and-investors.md
// §۴-۳ «دو عدد سود»، §۸-۴ کپشن استهلاک). ق۱۰ پک: این کامپوننت تنها جایی است که کپشن
// «استهلاک لحاظ نشده» رندر می‌شود — کارت‌های ۱۰ و ۱۲ به‌جای چیدمان خودشان همین را
// رندر می‌کنند، پس هیچ صفحه‌ای نمی‌تواند این کپشن را از قلم بیندازد.
//
// 🔴 هیچ ورودی/ستون/برآورد استهلاکی این‌جا یا هیچ‌جای دیگر این فاز نیست (BRIEF ت۲):
// عدد گم‌شده صریح، بهتر از عدد حدسی‌ای است که فاز ۲۱ را رد خواهد کرد.
//
// Source برای الگوی Card/Table: apps/bazaar/app/(protected)/reports/components/payment-breakdown-table.tsx
// Source برای الگوی Alert هشدار: apps/bazaar/app/(protected)/shifts/components/stale-shift-notice.tsx
'use client'

import {
  Alert,
  AlertDescription,
  AlertIcon,
  AlertTitle,
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardHeading,
  KeenIcon,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@atlas/ui'
import { formatToman } from '@/app/(protected)/products/lib/format'
import { formatPeriodLabel } from '@/app/(protected)/periods/types'
import type { PeriodPLReportData } from '@/app/(protected)/periods/types'

const JALALI_MONTH_NAMES = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
] as const

function periodTitle(data: PeriodPLReportData): string {
  if (data.quarter !== null) return formatPeriodLabel(data.jalaliYear, data.quarter)
  if (data.month !== null) {
    const name = JALALI_MONTH_NAMES[data.month - 1] ?? ''
    return `${data.jalaliYear.toLocaleString('fa-IR')} — ${name}`
  }
  return data.jalaliYear.toLocaleString('fa-IR')
}

interface PLLine {
  label: string
  value: number
  /** جمع‌بندی‌ها (سود ناخالص/سود خالص) پررنگ‌تر رندر می‌شوند. */
  emphasis?: boolean
}

export interface PeriodPlBreakdownProps {
  data: PeriodPLReportData
}

/**
 * بلوک مشترک سود دوره — کارت ۰۹ آن را می‌سازد، کارت‌های ۱۰ و ۱۲ آن را رندر می‌کنند
 * (ق۱۰). همیشه با همین یک تایپ از پاسخ GET /api/reports/period کار می‌کند.
 */
export function PeriodPlBreakdown({ data }: PeriodPlBreakdownProps) {
  const lines: PLLine[] = [
    { label: 'درآمد (فروش منهای مرجوعی تأییدشده)', value: data.revenue },
    { label: 'ارزش موجودی اول دوره', value: data.openingInventoryValue },
    { label: 'تمام‌شدهٔ خریدها و تولیدهای دوره', value: data.purchasesValue },
    { label: 'ارزش موجودی پایان دوره', value: data.closingInventoryValue },
    { label: 'بهای تمام‌شدهٔ کالای فروش‌رفته (COGS)', value: data.cogs, emphasis: true },
    { label: 'سود ناخالص', value: data.grossProfit, emphasis: true },
    { label: 'هزینه‌های دورهٔ جاری', value: data.periodExpenses },
    { label: 'سود خالص دوره', value: data.netProfit, emphasis: true },
  ]

  return (
    <Card>
      <CardHeader className="flex-wrap gap-2.5">
        <CardHeading className="flex flex-col gap-1">
          <span>سود دوره — {periodTitle(data)}</span>
          <span className="text-xs font-normal text-muted-foreground">
            بر مبنای میانگین موزون دوره‌ای؛ مبنای تقسیم سود — نه «سود ناخالص لحظه‌ای»ِ
            صفحهٔ فروش که روی آخرین قیمت خرید تقریب می‌زند (سند §۴-۳)
          </span>
        </CardHeading>
        <Badge
          variant={data.computed === 'snapshot' ? 'success' : 'warning'}
          appearance="light"
        >
          {data.computed === 'snapshot' ? 'عدد قطعی دورهٔ بسته' : 'محاسبهٔ زنده — تا بستن دوره قابل تغییر است'}
        </Badge>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* ق۱۰ / BRIEF ت۲ — سطر پذیرش: هیچ شرطی ندارد، همیشه رندر می‌شود. */}
        <Alert variant="warning" appearance="light">
          <AlertIcon><KeenIcon icon="information-2" /></AlertIcon>
          <AlertTitle>استهلاک لحاظ نشده</AlertTitle>
          <AlertDescription>
            این عدد شامل استهلاک دارایی‌های ثابت نیست — ماژول دارایی ثابت و استهلاک
            (فاز ۲۱) هنوز ساخته نشده. وقتی ساخته شود، سود خالص واقعی از این عدد کمتر
            خواهد بود. تا آن زمان، هیچ برآورد یا عدد دستی استهلاکی جایگزین این کپشن
            نمی‌شود — عدد گم‌شدهٔ صریح بهتر از عدد حدسی است.
          </AlertDescription>
        </Alert>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>سرفصل</TableHead>
              <TableHead className="text-end">مبلغ</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lines.map((line) => (
              <TableRow key={line.label}>
                <TableCell className={line.emphasis ? 'text-sm font-medium text-foreground' : 'text-sm text-muted-foreground'}>
                  {line.label}
                </TableCell>
                <TableCell
                  className={
                    line.emphasis
                      ? 'text-end font-mono text-sm font-semibold text-foreground'
                      : 'text-end font-mono text-sm text-muted-foreground'
                  }
                >
                  {formatToman(line.value)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {/* ق۲ بخش ۳ — فقط وقتی شمارش غیرصفر است رندر می‌شود؛ صفر چیزی نشان نمی‌دهد. */}
        {(data.uncostedProductCount > 0 || data.negativeQtyProductCount > 0) && (
          <div className="flex flex-col gap-1.5 text-xs text-muted-foreground">
            {data.uncostedProductCount > 0 && (
              <span>
                موجودی بدون بهای شناخته‌شده: {data.uncostedProductCount.toLocaleString('fa-IR')} کالا
              </span>
            )}
            {data.negativeQtyProductCount > 0 && (
              <span>
                کالا با موجودی منفی: {data.negativeQtyProductCount.toLocaleString('fa-IR')}
              </span>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
