'use client'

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
  issuanceFee: number
  onClose: () => void
}

export function BuySharesDialog({ maxPurchasable, unitPrice, issuanceFee, onClose }: BuySharesDialogProps) {
  const qc = useQueryClient()
  const quantity = maxPurchasable

  const purchase = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/shares/purchase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity }),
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
            <Input type="number" value={quantity} dir="ltr" disabled readOnly />
            <p className="text-xs text-muted-foreground">
              طبق تصمیم هیئت‌مدیره، فقط امکان خرید کل باقی‌مانده تا سقف ۲۰ سهم وجود دارد (هر سهم{' '}
              {formatNumber(unitPrice)} ریال)
            </p>
          </div>
          <div className="rounded-lg border border-dashed border-input px-4 py-3 space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">مبلغ سهام</span>
              <span dir="ltr">{formatNumber(quantity * unitPrice)} ریال</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">کارمزد صدور سهام</span>
              <span dir="ltr">{formatNumber(issuanceFee)} ریال</span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-dashed border-input">
              <span className="font-medium">مبلغ قابل پرداخت</span>
              <span className="font-semibold" dir="ltr">
                {formatNumber(quantity * unitPrice + issuanceFee)} ریال
              </span>
            </div>
          </div>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>انصراف</Button>
          <Button
            variant="primary"
            disabled={quantity < 1 || purchase.isPending}
            onClick={() => purchase.mutate()}
          >
            {purchase.isPending ? 'در حال انتقال به درگاه...' : 'پرداخت و خرید'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
