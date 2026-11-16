// Source: apps/bazaar/app/(protected)/inventory/[productId]/components/stock-moves-table.tsx
//   (دفتر یک کالا: جدول دسکتاپ + کارت موبایل، بدون DataGrid)
// فاز ۲۷ کارت ۲۴ (Q34=الف، Q28=الف) — فهرست پارتی‌های یک کالا.
//
// چه چیزی نشان داده می‌شود: شمارهٔ پارتی/سریال، تاریخ تولید و انقضا (جلالی)، مانده
// به واحد کالا، و نشان فارسی وضعیت انقضا. ترتیب همان FEFO سرور است — یعنی همان
// ترتیبی که صندوق واقعاً مصرف می‌کند؛ یک ترتیب دیگر در این صفحه به فروشنده دروغ
// می‌گفت که کدام جعبه اول می‌رود.
//
// چه چیزی عمداً نیامد: قیمت تمام‌شدهٔ هر پارتی و «ارزش مانده». بهای پارتی هنوز
// ستون ندارد (A5 پک پارتی را یک *بُعد* می‌کند، نه یک لایهٔ بهای مستقل) و نوشتن
// یک عدد حدسی زیر عنوان «ارزش» بدترین حالت است. ارزش‌گذاری در `/inventory` است.
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { toJalali } from '@atlas/persian-date'
import { Alert, AlertDescription, AlertIcon, Badge, Button, Card, KeenIcon, Skeleton } from '@atlas/ui'
import { formatItemQty } from '@/lib/units/format-item-qty'
import { useProductBatches } from '../../hooks/use-batches'
import { ExpiryBadge, expiryDaysLabel } from '../../components/expiry-badge'
import { OpenTracingCard } from './open-tracing-card'
import { SplitUnknownBatchSheet } from '../../components/split-unknown-batch-sheet'
import type { ProductBatchRow } from '../../types'

const KIND_LABEL = { BATCH: 'پارتی', SERIAL: 'سریال' } as const

export function ProductBatchesPanel({ productId }: { productId: string }) {
  const { data, isLoading } = useProductBatches(productId)
  const [splitTarget, setSplitTarget] = useState<ProductBatchRow | null>(null)

  if (isLoading) {
    return (
      <Card className="p-4 space-y-2">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
      </Card>
    )
  }

  const product = data?.data.product
  const items = data?.data.items ?? []
  const warnDays = data?.data.warnDays ?? 30
  const fmt = (qty: number) => formatItemQty(qty, product?.unitCode ?? null, product?.unit ?? null)

  return (
    <>
      <div className="flex items-center flex-wrap gap-2.5 justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold text-foreground">
            پارتی‌های «{product?.name ?? '—'}»
          </h1>
          <span className="text-sm text-muted-foreground">
            به ترتیب مصرف صندوق (زودترین انقضا اول) — آستانهٔ هشدار{' '}
            {warnDays.toLocaleString('fa-IR')} روز
          </span>
        </div>
        <div className="flex items-center gap-3">
          {product && (
            <Badge variant="secondary" appearance="light" size="sm">
              موجودی کالا: {fmt(product.stockQty ?? 0)}
            </Badge>
          )}
          <Button variant="outline" asChild>
            <Link href="/batches">
              <KeenIcon icon="arrow-right" className="size-4" />
              بازگشت
            </Link>
          </Button>
        </div>
      </div>

      {/* ردیابی هنوز روشن نیست ⟶ لحظهٔ Q34 */}
      {product && product.tracingMode === 'NONE' && (
        <OpenTracingCard
          productId={productId}
          productName={product.name}
          stockQty={product.stockQty ?? 0}
          featureTracing={data?.data.featureTracing ?? false}
          qtyLabel={fmt(product.stockQty ?? 0)}
        />
      )}

      <Card className="p-4 space-y-3">
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            هنوز پارتی‌ای برای این کالا ثبت نشده.
          </p>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-muted-foreground">
                    <th className="pb-2 text-start font-medium">شماره</th>
                    <th className="pb-2 text-center font-medium">نوع</th>
                    <th className="pb-2 text-center font-medium">تاریخ تولید</th>
                    <th className="pb-2 text-center font-medium">تاریخ انقضا</th>
                    <th className="pb-2 text-center font-medium">فاصله تا انقضا</th>
                    <th className="pb-2 text-center font-medium">مانده</th>
                    <th className="pb-2 text-center font-medium">وضعیت</th>
                    <th className="pb-2 text-end font-medium" />
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {items.map((b) => (
                    <tr key={b.id} className={b.isUnknown ? 'bg-muted/40' : undefined}>
                      <td className="py-2">
                        <span className="font-mono text-xs">{b.batchNo}</span>
                        {b.isUnknown && (
                          <Badge variant="warning" appearance="light" size="sm" className="ms-2">
                            نامعلوم
                          </Badge>
                        )}
                      </td>
                      <td className="py-2 text-center text-xs">{KIND_LABEL[b.kind]}</td>
                      <td className="py-2 text-center whitespace-nowrap">
                        {b.producedAt ? toJalali(b.producedAt) : '—'}
                      </td>
                      <td className="py-2 text-center whitespace-nowrap">
                        {b.expiresAt ? toJalali(b.expiresAt) : '—'}
                      </td>
                      <td className="py-2 text-center whitespace-nowrap text-xs">
                        {expiryDaysLabel(b.daysUntilExpiry)}
                      </td>
                      <td className="py-2 text-center font-mono">{fmt(b.qty)}</td>
                      <td className="py-2 text-center">
                        <ExpiryBadge status={b.status} />
                      </td>
                      <td className="py-2 text-end">
                        {b.isUnknown && (
                          <Button size="sm" variant="outline" onClick={() => setSplitTarget(b)}>
                            تقسیم
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden space-y-2">
              {items.map((b) => (
                <div key={b.id} className="border rounded-md p-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs">{b.batchNo}</span>
                    <ExpiryBadge status={b.status} />
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{KIND_LABEL[b.kind]}</span>
                    <span>مانده: {fmt(b.qty)}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>انقضا: {b.expiresAt ? toJalali(b.expiresAt) : '—'}</span>
                    <span>{expiryDaysLabel(b.daysUntilExpiry)}</span>
                  </div>
                  {b.isUnknown && (
                    <Button size="sm" variant="outline" onClick={() => setSplitTarget(b)}>
                      تقسیم پارتی نامعلوم
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </>
        )}

        {items.some((b) => b.isUnknown) && (
          <Alert variant="warning" appearance="light">
            <AlertIcon>
              <KeenIcon icon="information-2" />
            </AlertIcon>
            <AlertDescription>
              پارتی «نامعلوم» موجودی‌ای است که پیش از روشن‌شدن ردیابی در انبار بوده و
              شماره‌ای ندارد. در صندوق اول از همه مصرف می‌شود. هر وقت شمارش انبار انجام
              شد، می‌توانید آن را به پارتی‌های واقعی تقسیم کنید.
            </AlertDescription>
          </Alert>
        )}
      </Card>

      <SplitUnknownBatchSheet
        productId={productId}
        batch={splitTarget}
        unitCode={product?.unitCode ?? null}
        unit={product?.unit ?? null}
        onClose={() => setSplitTarget(null)}
      />
    </>
  )
}
