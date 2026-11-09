// Source: apps/etebar/app/dashboard/suppliers/_components/supplier-cards.tsx (card-list shape,
// empty state, loading skeleton) — kept as a **list**, not that file's grid, because the real
// user here is on a tablet (DECISIONS.md §ت۹) and a one-column list reads better at that width.
// Rows carry no input of any kind (پیوست۱ بند۲: فهرست فقط‌خواندنی) — every editable field lives
// inside the two sheets, each writing its own separate `Delivery`/`Discrepancy` record.
'use client'

import { useState } from 'react'
import { Card, CardContent, Badge, Button, EmptyState } from '@atlas/ui'
import { Package, Phone, Truck } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import type { FreightMode } from '@prisma/barname-client'
import { DeliverySheet } from './delivery-sheet'
import { DiscrepancySheet } from './discrepancy-sheet'

export interface DistributionWaybill {
  id: string
  number: string
  senderName: string
  senderPhone: string
  receiverName: string
  receiverPhone: string
  cargoDescription: string
  pieces: number
  amount: number
  freightMode: FreightMode
  originBranch: { name: string; city: { name: string } }
}

const freightModeLabel: Record<FreightMode, string> = {
  PREPAID: 'پیش‌کرایه (در مبدأ وصول شده)',
  COLLECT: 'پس‌کرایه — در مقصد وصول می‌شود',
}

export function DistributionList({ waybills }: { waybills: DistributionWaybill[] }) {
  const [sheet, setSheet] = useState<{ mode: 'delivery' | 'discrepancy'; waybill: DistributionWaybill } | null>(
    null,
  )

  if (waybills.length === 0) {
    return (
      <EmptyState
        title="برای امروز بارنامه‌ای در انتظار توزیع نیست"
        description="وقتی بارنامه‌ای به این شعبه برسد، همین‌جا نشان داده می‌شود"
      />
    )
  }

  return (
    <div className="space-y-4">
      {waybills.map((w) => (
        <Card key={w.id}>
          <CardContent className="p-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex-1 min-w-0 space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono font-semibold text-sm">{w.number}</span>
                <Badge variant={w.freightMode === 'COLLECT' ? 'warning' : 'secondary'} appearance="light" size="sm">
                  {freightModeLabel[w.freightMode]}
                </Badge>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-sm text-secondary-foreground">
                <div className="flex items-center gap-2">
                  <Truck className="size-3.5 shrink-0 text-muted-foreground" />
                  <span>فرستنده: {w.senderName} — {w.originBranch.city.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="size-3.5 shrink-0 text-muted-foreground" />
                  <span className="font-mono">گیرنده: {w.receiverName} — {w.receiverPhone}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Package className="size-3.5 shrink-0 text-muted-foreground" />
                  <span>{w.cargoDescription} — {w.pieces.toLocaleString('fa-IR')} بسته</span>
                </div>
                {w.freightMode === 'COLLECT' && (
                  <div className="font-semibold text-foreground">مبلغ وصولی: {formatCurrency(w.amount)}</div>
                )}
              </div>
            </div>
            <div className="flex gap-2 sm:flex-col shrink-0">
              <Button
                size="lg"
                variant="primary"
                className="min-h-11 px-5"
                onClick={() => setSheet({ mode: 'delivery', waybill: w })}
              >
                ثبت تحویل
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="min-h-11 px-5"
                onClick={() => setSheet({ mode: 'discrepancy', waybill: w })}
              >
                ثبت کسری/مفقودی
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}

      <DeliverySheet
        open={sheet?.mode === 'delivery'}
        waybill={sheet?.mode === 'delivery' ? sheet.waybill : null}
        onOpenChange={(open) => !open && setSheet(null)}
      />
      <DiscrepancySheet
        open={sheet?.mode === 'discrepancy'}
        waybill={sheet?.mode === 'discrepancy' ? sheet.waybill : null}
        onOpenChange={(open) => !open && setSheet(null)}
      />
    </div>
  )
}
