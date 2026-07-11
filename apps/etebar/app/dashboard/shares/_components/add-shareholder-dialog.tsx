'use client'

import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { PersonnelSelector } from '@/app/dashboard/credits/_components/personnel-selector'
import { useUpdateShareQuantity } from '@/hooks/use-shares'

export function AddShareholderDialog({ onClose }: { onClose: () => void }) {
  const [personnelId, setPersonnelId] = useState('')
  const [quantity, setQuantity] = useState('1')
  const mutation = useUpdateShareQuantity()

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>افزودن سهامدار جدید</DialogTitle>
        </DialogHeader>
        <DialogBody className="space-y-4">
          <div className="space-y-1.5">
            <Label>پرسنل</Label>
            <PersonnelSelector value={personnelId} onChange={setPersonnelId} />
          </div>
          <div className="space-y-1.5">
            <Label>تعداد سهام اولیه</Label>
            <Input type="number" min={0} value={quantity} onChange={(e) => setQuantity(e.target.value)} dir="ltr" />
          </div>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>انصراف</Button>
          <Button
            variant="primary"
            disabled={mutation.isPending || !personnelId}
            onClick={() => mutation.mutate(
              { personnelId, quantity: Number(quantity) },
              { onSuccess: onClose },
            )}
          >
            {mutation.isPending ? 'در حال ذخیره...' : 'تخصیص سهام'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
