// فاز ۲۴ گام ۳ / کارت ۲۸ — سطح نمایش عمومی گزارش (ت۴۶، ت۴۷، ت۴۹، ت۵۳، ت۵۴).
// 🔴 این فایل نباید هیچ نام گزارشی یا مفهوم حسابداری‌ای داشته باشد.
// ت۵۳/ت۵۴: ExportWatermark داخل PrintDocument رندر می‌شود وقتی definitionStatus=='DRAFT'.
// ت۳۳: PrintDocument فقط window.print() است — مرورگر PDF را تولید می‌کند.
// ⚠️ محتوای PrintDocument از <div> استفاده می‌کند، هرگز <header>/<footer> — چون CSS
//    چاپ PrintDocument این تگ‌های معنایی را پنهان می‌کند.
'use client'

import * as React from 'react'
import { PrintDocument } from '@atlas/print'
import { ExportWatermark } from '@atlas/export'
import { Card, Skeleton, EmptyState } from '@atlas/ui'
import { REPORT_DEFINITION_STATUS_LABELS } from '@/lib/accounting/report-status'
import type { ReportDefinitionStatus } from '@/lib/accounting/report-status'
import { useReportDefinitions, useRunReport, buildMetaDisplayItems } from '@/hooks/use-report'
import { ReportParameterBar } from './report-parameter-bar'
import { ReportTable } from './report-table'
import { ReportMeta } from './report-meta'
import { ReportToolbar } from './report-toolbar'

export interface ReportViewProps {
  /** کلید تعریف گزارش — هیچ ارزش ثابتی پیش‌فرض ندارد. */
  definitionKey: string
  /**
   * وضعیت تعریف گزارش — از سرور-کامپوننت صفحه می‌آید (یک بار DB fetch).
   * نبودش به معنی FINAL است (گزارش‌های سیستمی همیشه FINAL هستند).
   */
  definitionStatus?: ReportDefinitionStatus
}

/** مقادیر پیش‌فرض را از تعریف استخراج می‌کند. */
function extractDefaults(
  parameters: Array<{ key: string; default?: unknown }>,
): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const spec of parameters) {
    if (spec.default !== undefined) out[spec.key] = spec.default
  }
  return out
}

export function ReportView({ definitionKey, definitionStatus }: ReportViewProps) {
  const { data: definitionsData, isLoading: defsLoading } = useReportDefinitions()
  const definition = definitionsData?.data?.items?.find((d) => d.key === definitionKey)

  const [params, setParams] = React.useState<Record<string, unknown>>({})
  const [paramsInitialized, setParamsInitialized] = React.useState(false)

  // وقتی تعریف لود شد، پارامترهای پیش‌فرض را یک‌بار تنظیم کن
  React.useEffect(() => {
    if (!paramsInitialized && definition) {
      setParams(extractDefaults(definition.parameters))
      setParamsInitialized(true)
    }
  }, [definition, paramsInitialized])

  const { data: runData, isLoading: runLoading, error: runError } = useRunReport(
    definitionKey,
    params,
  )

  const result = runData?.data

  function handleParamChange(key: string, value: unknown) {
    setParams((prev) => ({ ...prev, [key]: value }))
  }

  const isDraft = definitionStatus === 'DRAFT'
  const watermarkText = isDraft ? REPORT_DEFINITION_STATUS_LABELS.DRAFT : undefined

  if (defsLoading && !definition) {
    return (
      <div className="p-6 space-y-3">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (!defsLoading && !definition) {
    return (
      <EmptyState
        title="گزارشی با این کلید وجود ندارد"
        description="آدرسی که دنبال می‌کنید در این سازمان تعریف نشده است."
      />
    )
  }

  return (
    <PrintDocument title={definition?.title}>
      {/* ت۵۴: نشان آب روی چاپ وقتی status==DRAFT */}
      {watermarkText ? <ExportWatermark text={watermarkText} /> : null}

      <Card className="overflow-hidden">
        {/* نوار ابزار: عنوان + اکسل + چاپ */}
        <ReportToolbar
          title={definition?.title ?? ''}
          definitionKey={definitionKey}
          params={params}
        />

        {/* نوار پارامتر: یک کنترل به‌ازای هر parameter در spec */}
        {definition && (
          <ReportParameterBar
            parameters={definition.parameters}
            values={params}
            onChange={handleParamChange}
            disabled={runLoading}
          />
        )}

        {/* متادیتا: واحد، دفتر، بازه، سطح، مجموعه‌ستون، مبنا */}
        {result && <ReportMeta items={buildMetaDisplayItems(result.meta)} />}

        {/* بدنهٔ اصلی */}
        {runLoading && !result && (
          <div className="p-6 space-y-2">
            {[...Array(8)].map((_, i) => (
              <Skeleton key={i} className={`h-4 ${i % 3 === 0 ? 'w-full' : i % 3 === 1 ? 'w-5/6' : 'w-4/6'}`} />
            ))}
          </div>
        )}

        {runError && (
          <div
            role="alert"
            className="m-4 rounded border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
            dir="rtl"
          >
            {(runError as Error).message ?? 'خطا در دریافت گزارش'}
          </div>
        )}

        {result && (
          <ReportTable
            columns={result.columns}
            groups={result.groups}
            footer={result.footer}
            meta={{ truncated: result.meta.truncated, rowCount: result.meta.rowCount }}
          />
        )}
      </Card>
    </PrintDocument>
  )
}
