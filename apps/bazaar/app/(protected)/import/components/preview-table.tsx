// Source: apps/bazaar/app/(protected)/pos/components/cart-items.tsx (الگوی رندر از یک state)
'use client'

import {
  Badge,
  Card,
  CardTable,
  Input,
  ScrollArea,
  ScrollBar,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@atlas/ui'
import { useMoney } from '@/hooks/use-money'
import type { ImportBatchItemRow } from '../types'

const STATUS_LABEL: Record<ImportBatchItemRow['status'], { label: string; variant: 'success' | 'info' | 'destructive' }> = {
  NEW: { label: 'جدید', variant: 'success' },
  DUPLICATE: { label: 'تکراری — قیمت خرید به‌روز می‌شود', variant: 'info' },
  PROBLEM: { label: 'مشکل‌دار', variant: 'destructive' },
}

function StatusBadge({ status }: { status: ImportBatchItemRow['status'] }) {
  const meta = STATUS_LABEL[status]
  return (
    <Badge variant={meta.variant} appearance="light" size="sm">
      {meta.label}
    </Badge>
  )
}

interface PreviewTableProps {
  items: ImportBatchItemRow[]
  /** قیمت‌های اصلاح‌شدهٔ کاربر، کلید rowId — بند الف-۲: هرچه کاربر اصلاح کند همان ذخیره می‌شود */
  priceOverrides: Record<string, number>
  onPriceChange: (rowId: string, value: number | null) => void
  /** پس از تأیید دیگر قابل ویرایش نیست */
  readOnly: boolean
}

export function PreviewTable({ items, priceOverrides, onPriceChange, readOnly }: PreviewTableProps) {
  const { formatMoney: fmt } = useMoney()
  function priceValue(item: ImportBatchItemRow): number | '' {
    const override = priceOverrides[item.id]
    if (override != null) return override
    return item.sellPricePreview ?? ''
  }

  function handleChange(item: ImportBatchItemRow, raw: string) {
    if (raw.trim() === '') {
      onPriceChange(item.id, null)
      return
    }
    const num = Number(raw)
    if (Number.isFinite(num) && num >= 0) onPriceChange(item.id, num)
  }

  return (
    <>
      {/* دسکتاپ — جدول */}
      <div className="hidden lg:block">
        <Card>
          <CardTable>
            <ScrollArea>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ردیف</TableHead>
                    <TableHead>نام کالا</TableHead>
                    <TableHead>کد فروشنده</TableHead>
                    <TableHead>واحد</TableHead>
                    <TableHead>مقدار</TableHead>
                    <TableHead>قیمت خرید</TableHead>
                    <TableHead>قیمت فروش پیشنهادی</TableHead>
                    <TableHead>وضعیت</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="text-sm font-mono">{item.rowIndex}</TableCell>
                      <TableCell className="text-sm font-medium">{item.rawName}</TableCell>
                      <TableCell className="text-sm font-mono text-muted-foreground" dir="ltr">
                        {item.supplierCode ?? '—'}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{item.unit ?? '—'}</TableCell>
                      <TableCell className="text-sm font-mono">{item.qty.toLocaleString('en-US')}</TableCell>
                      <TableCell className="text-sm font-mono">{fmt(item.unitPrice)}</TableCell>
                      <TableCell className="text-sm font-mono">
                        {item.status === 'PROBLEM' ? (
                          '—'
                        ) : (
                          <Input
                            type="number"
                            min={0}
                            step={1000}
                            dir="ltr"
                            className="w-32 font-mono"
                            placeholder="نیاز به بازبینی"
                            disabled={readOnly}
                            value={priceValue(item)}
                            onChange={(e) => handleChange(item, e.target.value)}
                          />
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <StatusBadge status={item.status} />
                          {item.problemReason && (
                            <span className="text-xs text-destructive">{item.problemReason}</span>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          </CardTable>
        </Card>
      </div>

      {/* موبایل — گرید کارت */}
      <div className="lg:hidden grid grid-cols-1 gap-3">
        {items.map((item) => (
          <Card key={item.id} className="p-4 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <span className="text-sm font-medium">
                {item.rowIndex}. {item.rawName}
              </span>
              <StatusBadge status={item.status} />
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>کد: {item.supplierCode ?? '—'}</span>
              <span>{item.unit ?? '—'}</span>
              <span className="font-mono">{item.qty.toLocaleString('en-US')} عدد</span>
            </div>
            <div className="flex items-center justify-between text-sm font-mono">
              <span>خرید: {fmt(item.unitPrice)}</span>
              {item.status !== 'PROBLEM' && (
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-muted-foreground font-sans">فروش:</span>
                  <Input
                    type="number"
                    min={0}
                    step={1000}
                    dir="ltr"
                    className="w-28 font-mono"
                    placeholder="نیاز به بازبینی"
                    disabled={readOnly}
                    value={priceValue(item)}
                    onChange={(e) => handleChange(item, e.target.value)}
                  />
                </div>
              )}
            </div>
            {item.problemReason && <p className="text-xs text-destructive">{item.problemReason}</p>}
          </Card>
        ))}
      </div>
    </>
  )
}
