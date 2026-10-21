// فاز ۲۱ — کارت جزئیات دارایی ثابت: اطلاعات، جدول استهلاک، واگذاری (کارت ۱۱).
//
// Source چیدمان صفحه و کارت‌های اطلاعاتی:
//   apps/bazaar/app/(protected)/periods/[id]/components/period-detail.tsx
//
// 🔴 totalDepreciation و bookValue از پاسخ GET /api/assets/[id] (کارت ۰۶) می‌آیند
// — محاسبهٔ مجدد سمت کلاینت ممنوع (کارت ۱۱ must).
'use client'

import { useState } from 'react'
import { toJalali } from '@atlas/persian-date'
import {
  Alert,
  AlertDescription,
  AlertIcon,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardHeading,
  KeenIcon,
  Skeleton,
} from '@atlas/ui'
import { formatToman } from '@/app/(protected)/products/lib/format'
import { DEPRECIATION_METHOD_LABEL, NOT_IN_SERVICE_LABEL } from '../../types'
import { useAssetDetail, useClearAssetInService } from '../hooks/use-asset-detail'
import { DepreciationScheduleTable } from './depreciation-schedule-table'
import { DisposalSheet } from './disposal-sheet'
import { InServiceSheet } from './in-service-sheet'

// برچسب نوع واگذاری — همهٔ مقادیر Prisma enum AssetDisposalKind
const DISPOSAL_KIND_LABEL: Record<string, string> = {
  SALE: 'فروش',
  SCRAP: 'اسقاط',
  LOSS: 'زیان',
}

export function AssetDetail({ id }: { id: string }) {
  const query = useAssetDetail(id)
  const asset = query.data?.data

  const [disposalSheetOpen, setDisposalSheetOpen] = useState(false)
  const [inServiceSheetOpen, setInServiceSheetOpen] = useState(false)
  const clearInService = useClearAssetInService(id)

  if (query.isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24 w-full rounded-md" />
        ))}
      </div>
    )
  }

  if (!asset) {
    return <p className="text-sm text-muted-foreground">دارایی یافت نشد.</p>
  }

  const isDisposed = asset.status === 'DISPOSED'
  // ق۱۳ (کارت ۳۸): hasEntries از طول آرایه — payload جزئیات _count ندارد
  const hasEntries = asset.depreciationEntries.length > 0
  const hasInServiceDate =
    asset.depreciationStartJalaliYear != null && asset.depreciationStartJalaliMonth != null

  return (
    <div className="space-y-5">
      {/* ── کارت اطلاعات اصلی دارایی ── */}
      <Card>
        <CardHeader className="flex-wrap items-center justify-between gap-2.5">
          <CardHeading className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-lg font-semibold text-foreground">{asset.name}</span>
              <Badge
                variant={isDisposed ? 'destructive' : 'success'}
                appearance="light"
              >
                {isDisposed ? 'واگذارشده' : 'فعال'}
              </Badge>
            </div>
            {asset.code && (
              <span className="text-xs text-muted-foreground font-mono">کد: {asset.code}</span>
            )}
          </CardHeading>
          {/* دکمه‌های مدیریت — فقط برای دارایی فعال */}
          {!isDisposed && (
            <div className="flex flex-wrap gap-2">
              {/* ق۱۳ (کارت ۳۸): دکمه‌های تاریخ آمادهٔ بهره‌برداری — فقط ADMIN+؛
                  نقش‌بندی سمت کلاینت نداریم چون همهٔ مسیر API با requireAdmin محافظت شده */}
              {hasEntries ? (
                // قفل: استهلاک ثبت‌شده — توضیح بدون دکمه
                <span className="text-xs text-muted-foreground self-center">
                  قفل — استهلاک ثبت شده است
                </span>
              ) : hasInServiceDate ? (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setInServiceSheetOpen(true)}
                  >
                    تغییر تاریخ
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => clearInService.mutate(undefined)}
                    disabled={clearInService.isPending}
                  >
                    برگرداندن به نه مشمول
                  </Button>
                </>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setInServiceSheetOpen(true)}
                >
                  ثبت تاریخ آمادهٔ بهره‌برداری
                </Button>
              )}
              <button
                type="button"
                onClick={() => setDisposalSheetOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-md border border-destructive/50 bg-destructive/5 px-3 py-1.5 text-sm text-destructive hover:bg-destructive/10 transition-colors"
              >
                <KeenIcon icon="exit" className="size-4" />
                واگذاری دارایی
              </button>
            </div>
          )}
        </CardHeader>

        <CardContent className="pb-5">
          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-3">
            {/* گروه دارایی */}
            <div>
              <dt className="text-xs text-muted-foreground mb-0.5">گروه دارایی</dt>
              <dd className="text-sm">{asset.assetGroup?.name ?? '—'}</dd>
            </div>
            {/* تأمین‌کننده */}
            <div>
              <dt className="text-xs text-muted-foreground mb-0.5">تأمین‌کننده</dt>
              <dd className="text-sm">{asset.supplier?.name ?? '—'}</dd>
            </div>
            {/* تاریخ اکتساب — جلالی */}
            <div>
              <dt className="text-xs text-muted-foreground mb-0.5">تاریخ اکتساب</dt>
              <dd className="text-sm font-mono">{toJalali(asset.acquiredAt)}</dd>
            </div>
            {/* بهای تمام‌شده */}
            <div>
              <dt className="text-xs text-muted-foreground mb-0.5">بهای تمام‌شده</dt>
              <dd className="text-sm font-mono">{formatToman(asset.cost)}</dd>
            </div>
            {/* ارزش اسقاط */}
            <div>
              <dt className="text-xs text-muted-foreground mb-0.5">ارزش اسقاط</dt>
              <dd className="text-sm font-mono">{formatToman(asset.salvageValue)}</dd>
            </div>
            {/* روش استهلاک */}
            <div>
              <dt className="text-xs text-muted-foreground mb-0.5">روش استهلاک</dt>
              <dd className="text-sm">{DEPRECIATION_METHOD_LABEL[asset.method]}</dd>
            </div>
            {/* عمر مفید یا نرخ سالانه */}
            <div>
              <dt className="text-xs text-muted-foreground mb-0.5">
                {asset.method === 'STRAIGHT_LINE' ? 'عمر مفید (سال)' : 'نرخ سالانه (٪)'}
              </dt>
              <dd className="text-sm font-mono">
                {asset.method === 'STRAIGHT_LINE'
                  ? (asset.usefulLifeYears != null ? `${asset.usefulLifeYears} سال` : '—')
                  : (asset.annualRatePercent != null ? `${asset.annualRatePercent}٪` : '—')}
              </dd>
            </div>
            {/* استهلاک انباشتهٔ پیش از ورود */}
            <div>
              <dt className="text-xs text-muted-foreground mb-0.5">استهلاک انباشتهٔ قبلی</dt>
              <dd className="text-sm font-mono">{formatToman(asset.priorAccumulatedDepreciation)}</dd>
            </div>
            {/* شروع استهلاک — ق۱۳ (کارت ۳۸): null = «نه مشمول استهلاک» */}
            <div>
              <dt className="text-xs text-muted-foreground mb-0.5">شروع استهلاک</dt>
              <dd className="text-sm font-mono">
                {asset.depreciationStartJalaliYear != null && asset.depreciationStartJalaliMonth != null
                  ? `${asset.depreciationStartJalaliYear}/${String(asset.depreciationStartJalaliMonth).padStart(2, '0')}`
                  : <span className="text-muted-foreground">{NOT_IN_SERVICE_LABEL}</span>}
              </dd>
            </div>
          </dl>

          {/* ── خلاصهٔ مالی — از API (هرگز محاسبه سمت کلاینت) ── */}
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-md border border-border bg-muted/30 p-3">
              <span className="text-xs text-muted-foreground block mb-1">
                استهلاک انباشته تا امروز
              </span>
              <span className="text-base font-semibold font-mono text-destructive">
                {formatToman(asset.totalDepreciation)}
              </span>
              <span className="text-xs text-muted-foreground block mt-0.5">
                شامل {formatToman(asset.priorAccumulatedDepreciation)} قبلی +{' '}
                {formatToman(asset.totalDepreciation - asset.priorAccumulatedDepreciation)} اجراشده
              </span>
            </div>
            <div className="rounded-md border border-border bg-muted/30 p-3">
              <span className="text-xs text-muted-foreground block mb-1">
                ارزش دفتری جاری
              </span>
              <span className="text-base font-semibold font-mono text-foreground">
                {formatToman(asset.bookValue)}
              </span>
            </div>
          </div>

          {/* یادداشت */}
          {asset.note && (
            <div className="mt-3">
              <dt className="text-xs text-muted-foreground mb-0.5">یادداشت</dt>
              <dd className="text-sm leading-6 text-muted-foreground">{asset.note}</dd>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── جدول استهلاک ── */}
      <DepreciationScheduleTable entries={asset.depreciationEntries} />

      {/* ── بخش واگذاری ── */}
      {isDisposed && asset.disposal ? (
        // دارایی‌ای که واگذار شده — نمایش فقط‌خواندنی
        <DisposalReadOnly disposal={asset.disposal} />
      ) : null}

      {/* سیشیت واگذاری */}
      {!isDisposed && (
        <DisposalSheet
          assetId={id}
          assetName={asset.name}
          bookValue={asset.bookValue}
          open={disposalSheetOpen}
          onOpenChange={setDisposalSheetOpen}
        />
      )}

      {/* سیشیت تاریخ آمادهٔ بهره‌برداری — ق۱۳ (کارت ۳۸) */}
      {!isDisposed && !hasEntries && (
        <InServiceSheet
          assetId={id}
          assetName={asset.name}
          open={inServiceSheetOpen}
          onOpenChange={setInServiceSheetOpen}
          acquiredAt={asset.acquiredAt}
        />
      )}
    </div>
  )
}

// ── واگذاری فقط‌خواندنی ─────────────────────────────────────────────────────

interface DisposalData {
  id: string
  kind: string
  disposedAt: string
  proceeds: number
  bookValueAtDisposal: number
  result: number
  note: string | null
}

function DisposalReadOnly({ disposal }: { disposal: DisposalData }) {
  const isGain = disposal.result > 0
  const isLoss = disposal.result < 0

  return (
    <Card>
      <CardHeader>
        <CardHeading className="flex flex-col gap-1">
          <span>واگذاری دارایی</span>
          <span className="text-xs font-normal text-muted-foreground">
            {toJalali(disposal.disposedAt)} — {DISPOSAL_KIND_LABEL[disposal.kind] ?? disposal.kind}
          </span>
        </CardHeading>
      </CardHeader>
      <CardContent className="pb-5 space-y-3">
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
          <div>
            <dt className="text-xs text-muted-foreground mb-0.5">نوع واگذاری</dt>
            <dd className="text-sm">{DISPOSAL_KIND_LABEL[disposal.kind] ?? disposal.kind}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground mb-0.5">تاریخ واگذاری</dt>
            <dd className="text-sm font-mono">{toJalali(disposal.disposedAt)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground mb-0.5">ارزش دفتری در زمان واگذاری</dt>
            <dd className="text-sm font-mono">{formatToman(disposal.bookValueAtDisposal)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground mb-0.5">عایدی</dt>
            <dd className="text-sm font-mono">{formatToman(disposal.proceeds)}</dd>
          </div>
        </dl>

        {/* فاز ۲۱ کارت ۲۲ (ق۱۰، سند §۶) — سود و زیان واگذاری هر دو غیرعملیاتی‌اند و
            هر دو جزء netProfit دوره‌اند؛ هر دو اکنون در گزارش سود دوره منظور می‌شوند. */}
        {isGain && (
          <Alert variant="info" appearance="light">
            <AlertIcon>
              <KeenIcon icon="information-2" />
            </AlertIcon>
            <AlertDescription>
              <span className="font-medium">سود واگذاری دارایی</span>
              <span className="block text-xs mt-1">
                {formatToman(disposal.result)} — درآمد غیرعملیاتی دورهٔ واگذاری و جزء
                سود خالص همان دوره است؛ در بخش «درآمدها و هزینه‌های غیرعملیاتی» گزارش
                سود دوره نمایش داده می‌شود.
              </span>
            </AlertDescription>
          </Alert>
        )}

        {isLoss && (
          <Alert variant="destructive" appearance="light">
            <AlertIcon>
              <KeenIcon icon="information-2" />
            </AlertIcon>
            <AlertDescription>
              <span className="font-medium">زیان واگذاری دارایی</span>
              <span className="block text-xs mt-1">
                {formatToman(Math.abs(disposal.result))} — هزینهٔ غیرعملیاتی دورهٔ
                واگذاری و جزء سود (یا زیان) خالص همان دوره است؛ در بخش «درآمدها و
                هزینه‌های غیرعملیاتی» گزارش سود دوره نمایش داده می‌شود.
              </span>
            </AlertDescription>
          </Alert>
        )}

        {disposal.result === 0 && (
          <Alert variant="info" appearance="light">
            <AlertIcon>
              <KeenIcon icon="information-2" />
            </AlertIcon>
            <AlertDescription>خنثی — ارزش دفتری برابر عایدی بود.</AlertDescription>
          </Alert>
        )}

        {disposal.note && (
          <div>
            <dt className="text-xs text-muted-foreground mb-0.5">یادداشت</dt>
            <dd className="text-sm text-muted-foreground leading-6">{disposal.note}</dd>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
