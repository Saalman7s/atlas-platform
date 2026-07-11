'use client'

import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { useUpdateShareQuantity } from '@/hooks/use-shares'
import type { ShareRow } from './shares-table'

export function EditShareDialog({ row, onClose }: { row: ShareRow; onClose: () => void }) {
  const [quantity, setQuantity] = useState(String(row.quantity))
  const mutation = useUpdateShareQuantity()

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>ویرایش تعداد سهام — {row.personnel?.firstName} {row.personnel?.lastName}</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <div className="space-y-1.5">
            <Label>تعداد سهام</Label>
            <Input type="number" min={0} value={quantity} onChange={(e) => setQuantity(e.target.value)} dir="ltr" />
          </div>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>انصراف</Button>
          <Button
            variant="primary"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate(
              { personnelId: row.personnelId, quantity: Number(quantity) },
              { onSuccess: onClose },
            )}
          >
            {mutation.isPending ? 'در حال ذخیره...' : 'ذخیره'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
