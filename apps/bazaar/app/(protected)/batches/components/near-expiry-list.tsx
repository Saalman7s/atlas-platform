// Source: apps/bazaar/app/(protected)/inventory/[productId]/components/stock-moves-table.tsx
//   (جدول دسکتاپ + کارت موبایل) + فیلترهای discrepancies-toolbar.
// فاز ۲۷ کارت ۲۴ (Q31=الف، Q31-ج) — «پارتی‌های نزدیک انقضا» برای همهٔ کالاها.
//
// آن‌چه عمداً از قطعهٔ تم نیامد: ستون قیمت/ارزش، نمودار و منوی کنش ردیفی. این صفحه
// یک **فهرست اقدام** است («کدام جعبه را امروز جلو بگذارم»), نه یک گزارش ارزش
// موجودی؛ ارزش‌گذاری جای دیگری است (`/inventory`) و تکرارش دو عدد رقیب می‌ساخت.
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { toJalali } from '@atlas/persian-date'
import { Badge, Button, Card, Input, KeenIcon, Skeleton } from '@atlas/ui'
import { formatItemQty } from '@/lib/units/format-item-qty'
import { useNearExpiryBatches } from '../hooks/use-batches'
import { ExpiryBadge, expiryDaysLabel } from './expiry-badge'

export function NearExpiryList() {
  const [status, setStatus] = useState<'NEAR_EXPIRY' | 'EXPIRED'>('NEAR_EXPIRY')
  const [search, setSearch] = useState('')
  const { data, isLoading } = useNearExpiryBatches({ status, search })

  const warnDays = data?.data.warnDays ?? 30
  const items = data?.data.items ?? []

  return (
    <Card className="p-4 space-y-4">
      <div className="flex flex-wrap items-center gap-2.5 justify-between">
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant={status === 'NEAR_EXPIRY' ? 'primary' : 'outline'}
            onClick={() => setStatus('NEAR_EXPIRY')}
          >
            نزدیک انقضا
          </Button>
          {/* افزودهٔ این کارت: پارتی منقضی در صندوق بلوکه می‌شود (Q31)؛ بدون این
              فیلتر هیچ فهرستی نشان نمی‌داد کدام جعبه باید کنار گذاشته شود. */}
          <Button
            size="sm"
            variant={status === 'EXPIRED' ? 'primary' : 'outline'}
            onClick={() => setStatus('EXPIRED')}
          >
            منقضی‌شده
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="info" appearance="light" size="sm">
            آستانهٔ هشدار: {warnDays.toLocaleString('fa-IR')} روز
          </Badge>
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جست‌وجوی نام کالا"
            className="w-56"
          />
        </div>
      </div>

      {/* 🔴 عدد «۳۰» جای دیگری هاردکد نیست: این جمله از Organization.expiryWarnDays
          خوانده می‌شود، تا فروشگاهی که عدد را عوض می‌کند بفهمد چرا فهرست عوض شد. */}
      <p className="text-sm text-muted-foreground">
        {status === 'NEAR_EXPIRY'
          ? `پارتی‌هایی که تا ${warnDays.toLocaleString('fa-IR')} روز آینده منقضی می‌شوند — این عدد از تنظیمات فروشگاه («روز هشدار انقضا») می‌آید.`
          : 'پارتی‌هایی که تاریخ انقضایشان گذشته است — فروش این‌ها در صندوق بسته است و فقط با تأیید مدیر عبور می‌کند.'}
      </p>

      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
        </div>
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {status === 'NEAR_EXPIRY'
            ? 'هیچ پارتی‌ای در بازهٔ هشدار نیست.'
            : 'هیچ پارتی منقضی‌شده‌ای نیست.'}
        </p>
      ) : (
        <>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th className="pb-2 text-start font-medium">کالا</th>
                  <th className="pb-2 text-start font-medium">پارتی / سریال</th>
                  <th className="pb-2 text-center font-medium">تاریخ انقضا</th>
                  <th className="pb-2 text-center font-medium">فاصله تا انقضا</th>
                  <th className="pb-2 text-center font-medium">مانده</th>
                  <th className="pb-2 text-center font-medium">وضعیت</th>
                  <th className="pb-2 text-end font-medium" />
                </tr>
              </thead>
              <tbody className="divide-y">
                {items.map((row) => (
                  <tr key={row.id}>
                    <td className="py-2">{row.product.name}</td>
                    <td className="py-2 font-mono text-xs">{row.batchNo}</td>
                    <td className="py-2 text-center whitespace-nowrap">{toJalali(row.expiresAt)}</td>
                    <td className="py-2 text-center whitespace-nowrap">
                      {expiryDaysLabel(row.daysUntilExpiry)}
                    </td>
                    <td className="py-2 text-center font-mono">
                      {formatItemQty(row.qty, row.product.unitCode, row.product.unit)}
                    </td>
                    <td className="py-2 text-center">
                      <ExpiryBadge status={row.status} />
                    </td>
                    <td className="py-2 text-end">
                      <Button size="sm" variant="outline" asChild>
                        <Link href={`/batches/${row.product.id}`}>پارتی‌های کالا</Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden space-y-2">
            {items.map((row) => (
              <Link
                key={row.id}
                href={`/batches/${row.product.id}`}
                className="block border rounded-md p-3 space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium">{row.product.name}</span>
                  <ExpiryBadge status={row.status} />
                </div>
                <p className="font-mono text-xs text-muted-foreground">{row.batchNo}</p>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>انقضا: {toJalali(row.expiresAt)}</span>
                  <span>{expiryDaysLabel(row.daysUntilExpiry)}</span>
                </div>
                <p className="text-xs">
                  مانده: {formatItemQty(row.qty, row.product.unitCode, row.product.unit)}
                </p>
              </Link>
            ))}
          </div>

          {data?.data.truncated && (
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <KeenIcon icon="information-2" className="size-3.5" />
              فهرست بریده شد — برای دیدن بقیه نام کالا را جست‌وجو کنید.
            </p>
          )}
        </>
      )}
    </Card>
  )
}
