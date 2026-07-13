'use client'

import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { formatNumber } from '@/lib/utils/format'

interface BuySharesDialogProps {
  maxPurchasable: number
  unitPrice: number
  onClose: () => void
}

export function BuySharesDialog({ maxPurchasable, unitPrice, onClose }: BuySharesDialogProps) {
  const qc = useQueryClient()
  const [quantity, setQuantity] = useState('1')
  const parsedQuantity = Number(quantity) || 0

  const purchase = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/shares/purchase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity: parsedQuantity }),
      })
      const result = await res.json()
      if (!res.ok || !result.success) throw new Error(result.error || 'خطا در ثبت خرید')
      return result.data as { paymentUrl: string }
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['my-shares'] })
      window.location.href = data.paymentUrl
    },
    onError: (e: Error) => toast.error(e.message),
  })

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>خرید سهم تعاونی</DialogTitle>
        </DialogHeader>
        <DialogBody className="space-y-4">
          <div className="space-y-1.5">
            <Label>تعداد سهم برای خرید</Label>
            <Input
              type="number"
              min={1}
              max={maxPurchasable}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              dir="ltr"
              autoFocus
            />
            <p className="text-xs text-muted-foreground">
              حداکثر مجاز برای خرید الان: {maxPurchasable.toLocaleString('fa-IR')} سهم (هر سهم {formatNumber(unitPrice)} ریال)
            </p>
          </div>
          <div className="rounded-lg border border-dashed border-input px-4 py-3 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">مبلغ قابل پرداخت</span>
            <span className="font-semibold" dir="ltr">{formatNumber(Math.max(parsedQuantity, 0) * unitPrice)} ریال</span>
          </div>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>انصراف</Button>
          <Button
            variant="primary"
            disabled={parsedQuantity < 1 || parsedQuantity > maxPurchasable || purchase.isPending}
            onClick={() => purchase.mutate()}
          >
            {purchase.isPending ? 'در حال انتقال به درگاه...' : 'پرداخت و خرید'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
