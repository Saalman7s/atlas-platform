'use client'

import { useState } from 'react'
import { Button, Input } from '@atlas/ui'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@atlas/ui'
import { useOpenShift } from '../hooks/use-shifts'

interface Props {
  open: boolean
  onOpenChange: (v: boolean) => void
}

export function OpenShiftDialog({ open, onOpenChange }: Props) {
  const [cash, setCash] = useState('')
  const openShift = useOpenShift()

  const handleSubmit = async () => {
    const amount = parseInt(cash.replace(/,/g, ''), 10) || 0
    await openShift.mutateAsync(amount)
    setCash('')
    onOpenChange(false)
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-sm">
        <AlertDialogHeader>
          <AlertDialogTitle>باز کردن شیفت</AlertDialogTitle>
          <AlertDialogDescription>
            موجودی اولیهٔ کشو را وارد کنید. اگر کشو خالی است، صفر بگذارید.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="py-2">
          <label className="mb-1 block text-sm text-muted-foreground">موجودی اولیهٔ کشو (تومان)</label>
          <Input
            type="number"
            min="0"
            step="1000"
            placeholder="0"
            value={cash}
            onChange={(e) => setCash(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
            autoFocus
          />
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel>انصراف</AlertDialogCancel>
          <Button variant="primary" disabled={openShift.isPending} onClick={handleSubmit}>
            {openShift.isPending ? 'در حال باز کردن...' : 'باز کردن شیفت'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
