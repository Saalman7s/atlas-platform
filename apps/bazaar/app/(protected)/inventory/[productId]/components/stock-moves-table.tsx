'use client'

import { Badge, Card } from '@atlas/ui'
import { toJalaliDateTime } from '@atlas/persian-date'
import { formatToman } from '../../../products/lib/format'
import { formatItemQty } from '@/lib/units/format-item-qty'
import type { StockMoveRow, StockMoveType } from '../../hooks/use-inventory'

const TYPE_LABEL: Record<StockMoveType, string> = {
  PURCHASE: 'خرید',
  SALE: 'فروش',
  RETURN: 'مرجوعی',
  ADJUSTMENT: 'اصلاح',
  UNPACK: 'تبدیل بسته',
}

const TYPE_VARIANT: Record<StockMoveType, 'success' | 'destructive' | 'info' | 'warning'> = {
  PURCHASE: 'success',
  SALE: 'destructive',
  RETURN: 'success',
  ADJUSTMENT: 'warning',
  UNPACK: 'info',
}

function sourceLabel(move: StockMoveRow): string {
  if (move.invoiceId) return `فاکتور #${move.invoiceId.slice(0, 8)}`
  if (move.salesReturnId) return `مرجوعی #${move.salesReturnId.slice(0, 8)}`
  if (move.importBatchId) return `ورود #${move.importBatchId.slice(0, 8)}`
  return move.note ?? '—'
}

interface StockMovesTableProps {
  moves: StockMoveRow[]
  isLoading: boolean
  unitCode?: string | null
  unit?: string | null
}

export function StockMovesTable({ moves, isLoading, unitCode = null, unit = null }: StockMovesTableProps) {
  const fmt = (qty: number) => formatItemQty(qty, unitCode, unit)
  return (
    <Card className="p-4 space-y-3">
      {isLoading ? (
        <p className="text-sm text-muted-foreground">در حال بارگذاری...</p>
      ) : moves.length === 0 ? (
        <p className="text-sm text-muted-foreground">هنوز حرکتی برای این کالا ثبت نشده.</p>
      ) : (
        <>
          {/* دسکتاپ — جدول */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th className="pb-2 text-start font-medium">تاریخ</th>
                  <th className="pb-2 text-center font-medium">نوع</th>
                  <th className="pb-2 text-center font-medium">تعداد</th>
                  <th className="pb-2 text-center font-medium">مانده پس از حرکت</th>
                  <th className="pb-2 text-center font-medium">قیمت واحد</th>
                  <th className="pb-2 text-start font-medium">سند مبدأ</th>
                  <th className="pb-2 text-start font-medium">کاربر</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {moves.map((move) => (
                  <tr key={move.id}>
                    <td className="py-2 text-muted-foreground whitespace-nowrap">{toJalaliDateTime(move.createdAt)}</td>
                    <td className="py-2 text-center">
                      <Badge variant={TYPE_VARIANT[move.type]} appearance="light" size="sm">
                        {TYPE_LABEL[move.type]}
                      </Badge>
                    </td>
                    <td className={`py-2 text-center font-mono ${move.qty > 0 ? 'text-success' : 'text-destructive'}`}>
                      {move.qty > 0 ? '+' : ''}
                      {fmt(move.qty)}
                    </td>
                    <td className="py-2 text-center font-mono">{fmt(move.balanceAfter)}</td>
                    <td className="py-2 text-center font-mono">{move.unitCost !== null ? formatToman(move.unitCost) : '—'}</td>
                    <td className="py-2">
                      <span className="text-xs">{sourceLabel(move)}</span>
                      {move.note && move.invoiceId === null && move.salesReturnId === null && move.importBatchId === null && (
                        <span className="block text-xs text-muted-foreground mt-0.5">{move.note}</span>
                      )}
                    </td>
                    <td className="py-2 text-xs text-muted-foreground">{move.createdByName ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* موبایل — کارت */}
          <div className="md:hidden space-y-2">
            {moves.map((move) => (
              <div key={move.id} className="border rounded-md p-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <Badge variant={TYPE_VARIANT[move.type]} appearance="light" size="sm">
                    {TYPE_LABEL[move.type]}
                  </Badge>
                  <span className={`font-mono text-sm ${move.qty > 0 ? 'text-success' : 'text-destructive'}`}>
                    {move.qty > 0 ? '+' : ''}
                    {fmt(move.qty)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{toJalaliDateTime(move.createdAt)}</span>
                  <span>مانده: {fmt(move.balanceAfter)}</span>
                </div>
                <p className="text-xs">{sourceLabel(move)}</p>
                {move.createdByName && <p className="text-xs text-muted-foreground">ثبت‌کننده: {move.createdByName}</p>}
              </div>
            ))}
          </div>
        </>
      )}
    </Card>
  )
}
