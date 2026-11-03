// فاز ۱۷ گام ۳ — فهرست سندهای تولید.
// Source: apps/bazaar/app/(protected)/purchases/components/purchase-list.tsx
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { toJalali } from '@atlas/persian-date'
import {
  Badge,
  Button,
  Card,
  CardContent,
  Input,
  KeenIcon,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@atlas/ui'
import { useMoney } from '@/hooks/use-money'
import { formatItemQty } from '@/lib/units/format-item-qty'
import { useProductionList } from '../hooks/use-production'
import {
  PRODUCTION_STATUS_LABEL,
  hasShortage,
  outputYield,
  type ProductionStatus,
} from '../types'

const STATUS_VARIANT: Record<ProductionStatus, 'secondary' | 'success' | 'destructive'> = {
  DRAFT: 'secondary',
  CONFIRMED: 'success',
  CANCELLED: 'destructive',
}

export function ProductionList() {
  const { formatMoney: fmt } = useMoney()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<string | null>(null)
  const [shortageOnly, setShortageOnly] = useState(false)
  const [page, setPage] = useState(1)

  const { data, isLoading } = useProductionList({ page, limit: 20, q, status, shortageOnly })
  const items = data?.data.items ?? []
  const pagination = data?.data.pagination

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2.5">
        <Input
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setPage(1)
          }}
          placeholder="جست‌وجو در کالای خروجی یا یادداشت"
          className="max-w-xs"
        />
        <Select
          value={status ?? '__all__'}
          onValueChange={(v) => {
            setStatus(v === '__all__' ? null : v)
            setPage(1)
          }}
        >
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">همهٔ وضعیت‌ها</SelectItem>
            <SelectItem value="DRAFT">پیش‌نویس</SelectItem>
            <SelectItem value="CONFIRMED">تأییدشده</SelectItem>
            <SelectItem value="CANCELLED">ابطال‌شده</SelectItem>
          </SelectContent>
        </Select>
        {/* دادهٔ خام دفتر مغایرت فاز ۱۹ — جریان بررسی علت این‌جا ساخته نشده */}
        <Button
          variant={shortageOnly ? 'mono' : 'outline'}
          size="sm"
          onClick={() => {
            setShortageOnly((v) => !v)
            setPage(1)
          }}
        >
          فقط دارای کمبود ورودی
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-muted-foreground">
                <tr>
                  <th className="text-start p-3 font-medium">تاریخ</th>
                  <th className="text-start p-3 font-medium">کالای خروجی</th>
                  <th className="text-start p-3 font-medium">مقدار</th>
                  <th className="text-start p-3 font-medium">بازده</th>
                  <th className="text-start p-3 font-medium">بهای کل</th>
                  <th className="text-start p-3 font-medium">بهای هر واحد</th>
                  <th className="text-start p-3 font-medium">وضعیت</th>
                  <th className="p-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {isLoading && (
                  <tr><td colSpan={8} className="p-6 text-center text-muted-foreground">در حال بارگذاری…</td></tr>
                )}
                {!isLoading && items.length === 0 && (
                  <tr><td colSpan={8} className="p-6 text-center text-muted-foreground">هیچ سند تولیدی ثبت نشده</td></tr>
                )}
                {items.map((row) => {
                  const y = outputYield(row)
                  return (
                    <tr key={row.id} className="hover:bg-muted/30">
                      <td className="p-3">{toJalali(row.producedAt)}</td>
                      <td className="p-3">
                        <div className="font-medium">{row.outputProduct?.name}</div>
                        {row.recipe && (
                          <div className="text-xs text-muted-foreground">بر اساس ترکیب تعریف‌شده</div>
                        )}
                      </td>
                      <td className="p-3">
                        {formatItemQty(row.outputQty, row.outputProduct?.unitCode, row.outputProduct?.unit)}
                      </td>
                      <td className="p-3">
                        {/* null یعنی «انتظار نامعلوم» — عمداً «۱۰۰٪» نشان داده نمی‌شود */}
                        {y.yieldPercent === null ? (
                          <span className="text-muted-foreground">—</span>
                        ) : (
                          <span className={y.yieldPercent < 90 ? 'text-warning' : undefined}>
                            {y.yieldPercent.toLocaleString('fa-IR')}٪
                          </span>
                        )}
                      </td>
                      <td className="p-3">{fmt(row.totalCost)}</td>
                      <td className="p-3">{fmt(row.outputUnitCost)}</td>
                      <td className="p-3">
                        <div className="flex items-center gap-1.5">
                          <Badge variant={STATUS_VARIANT[row.status]}>
                            {PRODUCTION_STATUS_LABEL[row.status]}
                          </Badge>
                          {hasShortage(row) && (
                            <Badge variant="warning" title="یکی از ورودی‌ها موجودی کافی نداشت">
                              کمبود ورودی
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className="p-3 text-end">
                        <Button variant="ghost" size="sm" asChild>
                          <Link href={`/production/${row.id}`}>
                            <KeenIcon icon="eye" className="size-4" />
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">
            {pagination.total.toLocaleString('fa-IR')} سند
          </span>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              قبلی
            </Button>
            <span className="text-sm">
              {page.toLocaleString('fa-IR')} از {pagination.totalPages.toLocaleString('fa-IR')}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              بعدی
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
