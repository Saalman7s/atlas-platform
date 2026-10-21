// فاز ۱۷ گام ۵ — صفحهٔ جزئیات یک دورهٔ مالی: بستن، اسنپ‌شات سود، جدول تقسیم، بازگشایی
// (کارت ۱۰). ترتیب رندر عیناً ترتیب هفت‌گانهٔ سند §۵-۴: پیش‌بررسی (۱) → سود دوره، شامل
// موجودی و COGS (۲-۳) → جدول تقسیم، شامل سرمایهٔ موزون و تسویه (۴-۶) → وضعیت/بازگشایی (۷).
//
// Source برای چیدمان صفحه-زیر-یک-فهرست: apps/bazaar/app/(protected)/purchases/[id]/page.tsx
// + purchases/components/purchase-detail.tsx (اسکلت Skeleton/دکمهٔ بازگشت/کارت‌های خلاصه).
'use client'

import {
  Alert,
  AlertDescription,
  AlertIcon,
  AlertTitle,
  Badge,
  Card,
  KeenIcon,
  Skeleton,
} from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'
import { useSession } from 'next-auth/react'
import { PeriodPlBreakdown } from '@/components/reports/period-pl-breakdown'
import { formatPeriodLabel, type PeriodStatus } from '../../types'
import { usePeriod, usePeriodPLReport, usePeriodPreflight, useStakeholderKinds } from '../hooks/use-period-detail'
import { ClosePeriodPanel } from './close-period-panel'
import { DepreciationApprovalButton } from './depreciation-approval'
import { ProfitDistributionTable } from './profit-distribution-table'
import { ReopenPeriodPanel } from './reopen-period-panel'

function PeriodStatusBadge({ status }: { status: PeriodStatus }) {
  // 🔴 هرگز OPEN/CLOSED خام — همیشه «باز»/«بسته» (الگوی کارت ۰۹).
  return (
    <Badge variant={status === 'OPEN' ? 'success' : 'destructive'} appearance="light">
      {status === 'OPEN' ? 'باز' : 'بسته'}
    </Badge>
  )
}

export function PeriodDetail({ id }: { id: string }) {
  const { data: session } = useSession()
  const isAdmin = session?.user?.role === 'ADMIN' || session?.user?.role === 'SUPER_ADMIN'
  const periodQuery = usePeriod(id)
  const period = periodQuery.data?.data

  const reportQuery = usePeriodPLReport(period?.jalaliYear, period?.quarter, Boolean(period))
  const report = reportQuery.data?.data

  const kindsQuery = useStakeholderKinds()

  // فاز ۲۱ کارت ۱۳: همان کوئری‌کلیدی که ClosePeriodPanel برای preflight می‌زند (کش
  // react-query مشترک، بدون درخواست تازه) — فقط برای گرفتن پیام آمادهٔ
  // DEPRECIATION_MONTHS_MISSING و پاس‌دادنش به period-pl-breakdown؛ enabled فقط وقتی
  // دوره باز است، چون PARTIAL روی دورهٔ بسته هرگز فریز نمی‌شود (ق۷ پک).
  const preflightQuery = usePeriodPreflight(id, Boolean(period?.status === 'OPEN'))
  const depreciationMissingFinding = preflightQuery.data?.data.findings.find(
    (f) => f.code === 'DEPRECIATION_MONTHS_MISSING',
  )

  if (periodQuery.isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24 w-full rounded-md" />
        ))}
      </div>
    )
  }

  if (!period) {
    return <p className="text-sm text-muted-foreground">دورهٔ مالی یافت نشد.</p>
  }

  const distributions = report?.computed === 'snapshot' ? report.distributions ?? [] : []
  // ق۱۲: featureCapital خاموش ⟹ بستن هیچ ProfitDistribution‌ای نمی‌سازد — جدول باید
  // کلاً غایب باشد، نه یک جدول خالی با پیام «داده‌ای نیست».
  const showDistributions = distributions.length > 0

  return (
    <div className="space-y-5">
      <Card className="p-4 flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-lg font-semibold text-foreground">
            {formatPeriodLabel(period.jalaliYear, period.quarter)}
          </span>
          <PeriodStatusBadge status={period.status} />
        </div>
        <span className="text-xs text-muted-foreground font-mono">
          {toJalali(period.startDate)} تا {toJalali(period.endDate)}
        </span>
      </Card>

      {/* ۰۴ شرط ۳ / ق۱۵ بند ۳ — هشدار ایستا، مستقل از نقش؛ هر کس این صفحه را ببیند
          باید بداند سند اختتامیه/افتتاحیه نیاز به صدور مجدد دارد.
          Source: apps/bazaar/app/(protected)/reports/period/components/period-report-client.tsx */}
      {period.entriesReissueRequired && (
        <Alert variant="warning" appearance="light">
          <AlertIcon>
            <KeenIcon icon="information-2" />
          </AlertIcon>
          <AlertTitle>اسناد حسابداری نیاز به صدور مجدد دارند</AlertTitle>
          <AlertDescription>
            این دوره بازگشایی شده است؛ سند اختتامیهٔ این دوره و افتتاحیهٔ دورهٔ بعد باید
            مجدد صادر شود — گام ۸ فاز ۲۴
          </AlertDescription>
        </Alert>
      )}

      {period.status === 'OPEN' && (
        <ClosePeriodPanel
          id={id}
          jalaliYear={period.jalaliYear}
          quarter={period.quarter}
          startDate={period.startDate}
          endDate={period.endDate}
          depreciationCoverage={period.depreciationCoverage}
        />
      )}

      {reportQuery.isLoading && !report ? (
        <Skeleton className="h-64 w-full rounded-md" />
      ) : report ? (
        <>
          {/* ق۱۰: period-pl-breakdown عیناً رندر می‌شود — کپشن استهلاک و badge
              computed داخل همان کامپوننت است، این‌جا چیدمان دوباره نمی‌شود.
              فاز ۲۱ کارت ۱۳: coverage از همان report (کارت ۰۹) + پیام آمادهٔ preflight
              بالا — دقیقاً همان جمله‌ای که ClosePeriodPanel کنارش لینک رفع می‌گذارد. */}
          <PeriodPlBreakdown
            data={report}
            coverage={{
              status: report.depreciationCoverage,
              depreciationExpense: report.depreciationExpense,
              missingMonthsMessage: depreciationMissingFinding?.message,
              // فاز ۲۱ کارت ۳۳ (ق۱۲ بند ۵) — تأیید مدیر: از همان snapshot پاسخ کارت ۳۲
              approval: report.depreciationApproval,
              // فاز ۲۱ کارت ۴۳ (OQ-6 = ب) — مستقیم از همان report (کارت ۰۹/۳۶).
              noneSubject: report.depreciationNoneSubject,
              assetCount: report.depreciationAssetCount,
            }}
          />

          {/* فاز ۲۱ کارت ۳۳ (ق۱۲ بند ۲ب) — دکمهٔ تأیید استهلاک: فقط برای مدیر،
              دورهٔ بسته، COVERED، و بدون تأیید قبلی. */}
          {isAdmin &&
            report.computed === 'snapshot' &&
            report.depreciationCoverage === 'COVERED' &&
            !report.depreciationApproval && (
              <DepreciationApprovalButton
                periodId={id}
                jalaliYear={period.jalaliYear}
                quarter={period.quarter}
              />
            )}

          {showDistributions && (
            <ProfitDistributionTable
              distributions={distributions}
              kindMap={kindsQuery.data}
              netProfit={report.netProfit}
            />
          )}
        </>
      ) : null}

      {/* فاز ۲۱ کارت ۳۳ (ق۱۲ بند ۴) — depreciationApproval از period row (نه report)
          پاس داده می‌شود تا ReopenPeriodPanel بتواند هشدار «تأیید پاک می‌شود» را
          نمایش بدهد حتی اگر report هنوز لود نشده باشد. */}
      {period.status === 'CLOSED' && (
        <ReopenPeriodPanel id={id} depreciationApproval={period.depreciationApproval} />
      )}
    </div>
  )
}
