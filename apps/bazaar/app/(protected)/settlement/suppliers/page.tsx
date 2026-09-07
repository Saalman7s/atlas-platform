// گزارش تسویه با تأمین‌کننده — فاز ۴ بند ۴. کنار گزارش تسویهٔ شرکت پشتیبان (/settlement) —
// دو روی یک سکه‌اند (docs/bazaar/features/suppliers-and-settlement.md بند ۴).
// Source: vendor/metronic/metronic-tailwind-react-concepts/app/store-inventory/order-list-products/page.tsx (الگوی هدر container-fluid)
'use client'

import { Fragment, Suspense, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { toJalali } from '@atlas/persian-date'
import {
  Card,
  Container,
  EmptyState,
  Input,
  KeenIcon,
  Label,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@atlas/ui'
import { Button } from '@atlas/ui'
import { formatToman } from '../../products/lib/format'
import { useSupplierOptions } from '../../products/hooks/use-products'
import { useExhibitionList } from '../../sponsors/hooks/use-sponsors'
import { useSupplierSettlement } from './hooks/use-supplier-settlement'
import type { SupplierSettlementRow } from './types'

function exportCsv(suppliers: SupplierSettlementRow[]) {
  const rows = [['تأمین‌کننده', 'شمارهٔ فاکتور', 'نمایشگاه', 'تاریخ', 'تعداد اقلام', 'بدهی ما', 'درآمد ناخالص', 'سود ناخالص']]
  for (const supplier of suppliers) {
    for (const invoice of supplier.invoices) {
      rows.push([
        supplier.supplierName,
        invoice.number,
        invoice.exhibitionTitle ?? '',
        invoice.confirmedAt ? toJalali(invoice.confirmedAt) : '',
        String(invoice.itemCount),
        String(invoice.debtToSupplier),
        String(invoice.grossRevenue),
        String(invoice.netMargin),
      ])
    }
  }
  const csv = rows.map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(',')).join('\n')
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `تسویه-تامین-کننده-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export default function SupplierSettlementPage() {
  return (
    <Suspense fallback={null}>
      <SupplierSettlementPageInner />
    </Suspense>
  )
}

// `useSearchParams` در App Router به Suspense boundary نیاز دارد — الگوی
// apps/bazaar/app/(protected)/pos/page.tsx. فقط برای خواندن `supplierId` اولیه از لینک
// صفحهٔ مدیریت تأمین‌کننده (/suppliers) استفاده می‌شود؛ بعد از آن state معمولی است.
function SupplierSettlementPageInner() {
  const initialSupplierId = useSearchParams().get('supplierId')
  const [supplierId, setSupplierId] = useState<string | null>(initialSupplierId)
  const [exhibitionId, setExhibitionId] = useState<string | null>(null)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [expanded, setExpanded] = useState<string | null>(null)

  const supplierOptions = useSupplierOptions()
  const exhibitions = useExhibitionList()
  const { data, isLoading } = useSupplierSettlement({
    supplierId,
    exhibitionId,
    from: from || null,
    to: to || null,
  })

  const suppliers = data?.data.suppliers ?? []

  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-bold text-foreground">تسویه با تأمین‌کننده</h1>
        <span className="text-sm text-muted-foreground">
          بدهی ما به هر تأمین‌کننده، درآمد ناخالص و سود ناخالص — فقط فاکتورهای ثبت‌شده ·{' '}
          <Link href="/settlement" className="text-primary hover:underline">
            تسویه با شرکت پشتیبان →
          </Link>
        </span>
      </div>

      <div className="space-y-4">
          <Card className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">تأمین‌کننده</Label>
              <select
                className="border-input bg-background flex h-9 w-full rounded-md border px-3 text-sm"
                value={supplierId ?? ''}
                onChange={(e) => setSupplierId(e.target.value || null)}
              >
                <option value="">همهٔ تأمین‌کنندگان</option>
                {(supplierOptions.data?.data ?? []).map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">نمایشگاه</Label>
              <select
                className="border-input bg-background flex h-9 w-full rounded-md border px-3 text-sm"
                value={exhibitionId ?? ''}
                onChange={(e) => setExhibitionId(e.target.value || null)}
              >
                <option value="">همهٔ نمایشگاه‌ها</option>
                {(exhibitions.data?.data.items ?? []).map((ex) => (
                  <option key={ex.id} value={ex.id}>{ex.title}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">از تاریخ</Label>
              <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">تا تاریخ</Label>
              <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
          </Card>

          <Card className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <p className="text-sm text-muted-foreground">بدهی ما (مجموع)</p>
              <p className="text-2xl font-mono font-semibold">{formatToman(data?.data.totalDebt ?? 0)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">درآمد ناخالص</p>
              <p className="text-2xl font-mono font-semibold">{formatToman(data?.data.totalGrossRevenue ?? 0)}</p>
            </div>
            <div className="flex items-center justify-between sm:block">
              <div>
                <p className="text-sm text-muted-foreground">سود ناخالص ما</p>
                <p className="text-2xl font-mono font-semibold">{formatToman(data?.data.totalMargin ?? 0)}</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="sm:mt-2"
                disabled={suppliers.length === 0}
                onClick={() => exportCsv(suppliers)}
              >
                <KeenIcon icon="exit" className="me-2 size-4" />
                خروجی CSV
              </Button>
            </div>
          </Card>

          {isLoading ? (
            <Skeleton className="h-40 w-full rounded-md" />
          ) : suppliers.length === 0 ? (
            <EmptyState title="فاکتوری یافت نشد" description="با این فیلتر هیچ فاکتور ثبت‌شده‌ای یافت نشد" illustration="1" />
          ) : (
            <>
              {/* دسکتاپ — جدول با drill-down */}
              <div className="hidden lg:block">
                <Card>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead />
                        <TableHead>تأمین‌کننده</TableHead>
                        <TableHead>تعداد اقلام</TableHead>
                        <TableHead>بدهی ما</TableHead>
                        <TableHead>درآمد ناخالص</TableHead>
                        <TableHead>سود ناخالص</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {suppliers.map((supplier) => (
                        // ⚠️ کلید باید روی خودِ عنصر map باشد، نه روی <TableRow> داخلش
                        <Fragment key={supplier.supplierId}>
                          <TableRow
                            className="cursor-pointer"
                            onClick={() => setExpanded(expanded === supplier.supplierId ? null : supplier.supplierId)}
                          >
                            <TableCell className="w-8">
                              <KeenIcon
                                icon={expanded === supplier.supplierId ? 'up' : 'down'}
                                className="size-3 text-muted-foreground"
                              />
                            </TableCell>
                            <TableCell className="text-sm font-medium">{supplier.supplierName}</TableCell>
                            <TableCell className="font-mono text-sm">{supplier.itemCount.toLocaleString('en-US')}</TableCell>
                            <TableCell className="font-mono text-sm font-medium">{formatToman(supplier.debtToSupplier)}</TableCell>
                            <TableCell className="font-mono text-sm">{formatToman(supplier.grossRevenue)}</TableCell>
                            <TableCell className="font-mono text-sm">{formatToman(supplier.netMargin)}</TableCell>
                          </TableRow>
                          {expanded === supplier.supplierId &&
                            supplier.invoices.map((invoice) => (
                              <TableRow key={invoice.id} className="bg-muted/30">
                                <TableCell />
                                <TableCell colSpan={2} className="text-xs text-muted-foreground">
                                  فاکتور {invoice.number}
                                  {invoice.exhibitionTitle && ` · ${invoice.exhibitionTitle}`}
                                  {invoice.confirmedAt && ` · ${toJalali(invoice.confirmedAt)}`}
                                </TableCell>
                                <TableCell className="font-mono text-xs">{formatToman(invoice.debtToSupplier)}</TableCell>
                                <TableCell className="font-mono text-xs">{formatToman(invoice.grossRevenue)}</TableCell>
                                <TableCell className="font-mono text-xs">{formatToman(invoice.netMargin)}</TableCell>
                              </TableRow>
                            ))}
                        </Fragment>
                      ))}
                    </TableBody>
                  </Table>
                </Card>
              </div>

              {/* موبایل — کارت */}
              <div className="lg:hidden grid grid-cols-1 gap-3">
                {suppliers.map((supplier) => (
                  <Card key={supplier.supplierId} className="p-4 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">{supplier.supplierName}</span>
                      <span className="font-mono text-sm font-medium">{formatToman(supplier.debtToSupplier)}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {supplier.itemCount} قلم · درآمد {formatToman(supplier.grossRevenue)} · سود {formatToman(supplier.netMargin)}
                    </p>
                  </Card>
                ))}
              </div>
            </>
          )}
      </div>
    </Container>
  )
}
