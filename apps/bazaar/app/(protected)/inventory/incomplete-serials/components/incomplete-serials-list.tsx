// Source: apps/bazaar/app/(protected)/inventory/[productId]/components/stock-moves-table.tsx
//   (جدول دسکتاپ + کارت موبایل) — همان ساختار، با یک ورودی در هر ردیف.
// فاز ۲۷ کارت ۲۴ (Q36=الف) — «سریال‌های ناتمام».
//
// شکل صفحه عمداً «یک ورودی در هر ردیف» است و نه یک برگهٔ کناری در هر ردیف: کاری
// که اپراتور می‌کند خواندن یک سریال از روی جعبه و تایپش است، ده‌تا پشت سر هم.
// هر کلیک اضافه در این حلقه یک جعبه بیشتر روی پیشخوان می‌ماند. Enter همان ردیف
// را ثبت می‌کند.
//
// چه چیزی عمداً از قطعهٔ تم نیامد: ویرایش درجای شمارهٔ فاکتور، مبلغ و دکمهٔ «باز
// کردن فاکتور». 🔴 فاکتور فروش از لحظهٔ فروش قطعی است (Q36) — هر کنشی در این صفحه
// که بوی تغییر فاکتور بدهد، همان وعده را می‌شکند. شمارهٔ فاکتور فقط یک لینک
// خواندنی است.
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { toJalaliDateTime } from '@atlas/persian-date'
import { Alert, AlertDescription, AlertIcon, Button, Card, Input, KeenIcon, Skeleton } from '@atlas/ui'
import { formatItemQty } from '@/lib/units/format-item-qty'
import { useCompleteSerial, useIncompleteSerials } from '../hooks/use-incomplete-serials'
import type { IncompleteSerialRow } from '../types'

export function IncompleteSerialsList() {
  const [search, setSearch] = useState('')
  const { data, isLoading } = useIncompleteSerials(search)
  const items = data?.data.items ?? []

  return (
    <Card className="p-4 space-y-4">
      <div className="flex flex-wrap items-center gap-2.5 justify-between">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="جست‌وجوی نام کالا"
          className="w-56"
        />
        {items.length > 0 && (
          <span className="text-sm text-muted-foreground">
            {items.length.toLocaleString('fa-IR')} ردیف در انتظار سریال
          </span>
        )}
      </div>

      <Alert variant="info" appearance="light">
        <AlertIcon>
          <KeenIcon icon="information-2" />
        </AlertIcon>
        <AlertDescription>
          ثبت سریال فقط همان ردیف انبار را کامل می‌کند؛ فاکتور فروش، مبلغ و موجودی
          هیچ‌کدام تغییر نمی‌کنند.
        </AlertDescription>
      </Alert>

      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground">هیچ سریال ناتمامی باقی نمانده.</p>
      ) : (
        <>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th className="pb-2 text-start font-medium">فاکتور</th>
                  <th className="pb-2 text-center font-medium">تاریخ فروش</th>
                  <th className="pb-2 text-start font-medium">کالا</th>
                  <th className="pb-2 text-center font-medium">مقدار</th>
                  <th className="pb-2 text-start font-medium">شمارهٔ سریال</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {items.map((row) => (
                  <SerialRow key={row.id} row={row} />
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden space-y-2">
            {items.map((row) => (
              <SerialCard key={row.id} row={row} />
            ))}
          </div>
        </>
      )}
    </Card>
  )
}

function useRowState(row: IncompleteSerialRow) {
  const [value, setValue] = useState('')
  const complete = useCompleteSerial()
  const submit = () => {
    if (value.trim().length === 0 || complete.isPending) return
    complete.mutate({ id: row.id, batchNo: value.trim() })
  }
  return { value, setValue, complete, submit }
}

function invoiceLabel(row: IncompleteSerialRow) {
  return row.invoiceNumber ?? '—'
}

function SerialRow({ row }: { row: IncompleteSerialRow }) {
  const { value, setValue, complete, submit } = useRowState(row)
  return (
    <tr>
      <td className="py-2">
        {row.invoiceId ? (
          <Link href={`/invoices/${row.invoiceId}`} className="text-primary hover:underline">
            {invoiceLabel(row)}
          </Link>
        ) : (
          invoiceLabel(row)
        )}
      </td>
      <td className="py-2 text-center whitespace-nowrap text-muted-foreground">
        {toJalaliDateTime(row.soldAt)}
      </td>
      <td className="py-2">
        <span>{row.productNameAtSale}</span>
        <span className="block text-xs text-muted-foreground font-mono">
          {row.placeholderBatchNo}
        </span>
      </td>
      <td className="py-2 text-center font-mono">
        {formatItemQty(row.qty, row.product.unitCode, row.product.unit)}
      </td>
      <td className="py-2">
        <div className="flex items-center gap-2">
          <Input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
            placeholder="سریال روی جعبه"
            className="w-48"
            disabled={complete.isPending}
          />
          <Button size="sm" disabled={value.trim().length === 0 || complete.isPending} onClick={submit}>
            ثبت
          </Button>
        </div>
      </td>
    </tr>
  )
}

function SerialCard({ row }: { row: IncompleteSerialRow }) {
  const { value, setValue, complete, submit } = useRowState(row)
  return (
    <div className="border rounded-md p-3 space-y-2">
      <div className="flex items-center justify-between">
        <span className="font-medium">{row.productNameAtSale}</span>
        <span className="text-xs text-muted-foreground">فاکتور {invoiceLabel(row)}</span>
      </div>
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>{toJalaliDateTime(row.soldAt)}</span>
        <span className="font-mono">{row.placeholderBatchNo}</span>
      </div>
      <div className="flex items-center gap-2">
        <Input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          placeholder="سریال روی جعبه"
          disabled={complete.isPending}
        />
        <Button size="sm" disabled={value.trim().length === 0 || complete.isPending} onClick={submit}>
          ثبت
        </Button>
      </div>
    </div>
  )
}
