// Card 22 — flow gap fix (issue → distribution), step 1: the "ارسال شد" action that moves a
// waybill `REGISTERED → IN_TRANSIT`. List shape follows
// `../../distribution/_components/distribution-list.tsx` (read-only rows, every mutating action
// a `Button` calling the API directly, `router.refresh()` on success) — kept local to this
// card's own `issue/_components` rather than importing that file, which belongs to card 9/21.
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Card, CardContent, Button, EmptyState } from '@atlas/ui'
import { Package, MapPin } from 'lucide-react'

export interface PendingDispatchWaybill {
  id: string
  number: string
  senderName: string
  cargoDescription: string
  pieces: number
  destBranch: { name: string; city: { name: string } }
}

export function PendingDispatchList({ waybills }: { waybills: PendingDispatchWaybill[] }) {
  const router = useRouter()
  const [pendingId, setPendingId] = useState<string | null>(null)

  const dispatch = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/waybills/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'DISPATCH' }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'ثبت ارسال ناموفق بود')
      return json.data
    },
    onSuccess: () => {
      toast.success('بارنامه ارسال شد')
      router.refresh()
    },
    onError: (error: Error) => toast.error(error.message),
    onSettled: () => setPendingId(null),
  })

  if (waybills.length === 0) {
    return (
      <EmptyState
        title="بارنامه‌ای در انتظار ارسال نیست"
        description="بارنامه‌های تازه‌صادرشده‌ی این شعبه، تا ارسال، همین‌جا نشان داده می‌شوند"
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
                  <MapPin className="size-3.5 shrink-0" />
                  مقصد: {w.destBranch.city.name} — {w.destBranch.name}
                </span>
                <span className="flex items-center gap-1.5">
                  <Package className="size-3.5 shrink-0" />
                  {w.cargoDescription} — {w.pieces.toLocaleString('fa-IR')} بسته
                </span>
              </div>
            </div>
            <Button
              size="lg"
              variant="primary"
              className="min-h-11 px-5 shrink-0"
              disabled={dispatch.isPending && pendingId === w.id}
              onClick={() => {
                setPendingId(w.id)
                dispatch.mutate(w.id)
              }}
            >
              ارسال شد
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
