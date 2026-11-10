// Card 22 — flow gap fix (issue → distribution), step 2: the "رسید به شعبه" action that moves a
// waybill `IN_TRANSIT → AWAITING_DISTRIBUTION`, the status `distribution-list.tsx` (card 9/21)
// actually reads. Own file, beside that one but not importing or editing it — card 21 owns it.
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Card, CardContent, Button, EmptyState } from '@atlas/ui'
import { Package, Truck } from 'lucide-react'

export interface InboundTransitWaybill {
  id: string
  number: string
  senderName: string
  cargoDescription: string
  pieces: number
  originBranch: { name: string; city: { name: string } }
}

export function InboundTransitList({ waybills }: { waybills: InboundTransitWaybill[] }) {
  const router = useRouter()
  const [pendingId, setPendingId] = useState<string | null>(null)

  const arrive = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/waybills/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'ARRIVE' }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'ثبت رسیدن ناموفق بود')
      return json.data
    },
    onSuccess: () => {
      toast.success('بارنامه به شعبه رسید')
      router.refresh()
    },
    onError: (error: Error) => toast.error(error.message),
    onSettled: () => setPendingId(null),
  })

  if (waybills.length === 0) {
    return (
      <EmptyState
        title="بارنامه‌ای در راه این شعبه نیست"
        description="بارنامه‌هایی که از شعبه‌ی مبدأ ارسال شده‌اند، تا رسیدن، همین‌جا نشان داده می‌شوند"
      />
    )
  }

  return (
    <div className="space-y-3">
      {waybills.map((w) => (
        <Card key={w.id}>
          <CardContent className="p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono font-semibold text-sm">{w.number}</span>
                <span className="text-sm text-secondary-foreground">فرستنده: {w.senderName}</span>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Truck className="size-3.5 shrink-0" />
                  مبدأ: {w.originBranch.city.name} — {w.originBranch.name}
                </span>
                <span className="flex items-center gap-1.5">
                  <Package className="size-3.5 shrink-0" />
                  {w.cargoDescription} — {w.pieces.toLocaleString('fa-IR')} بسته
                </span>
              </div>
            </div>
            <Button
              size="lg"
              variant="outline"
              className="min-h-11 px-5 shrink-0"
              disabled={arrive.isPending && pendingId === w.id}
              onClick={() => {
                setPendingId(w.id)
                arrive.mutate(w.id)
              }}
            >
              رسید به شعبه
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
