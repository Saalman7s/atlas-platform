'use client'

import { useState } from 'react'
import { Button, Input, Textarea } from '@atlas/ui'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@atlas/ui'
import { useCloseShift } from '../hooks/use-shifts'
import { formatToman } from '../../products/lib/format'
import type { ShiftRow } from '../types'

interface Props {
  shift: ShiftRow
  open: boolean
  onOpenChange: (v: boolean) => void
}

export function CloseShiftDialog({ shift, open, onOpenChange }: Props) {
  const [counted, setCounted] = useState('')
  const [note, setNote] = useState('')
  const closeShift = useCloseShift()

  const countedNum = parseInt(counted.replace(/,/g, ''), 10) || 0
  // مغایرت را real-time نشان می‌دهیم (expectedCash هنوز نداریم — بعد از بستن محاسبه می‌شود)
  // فقط خلاصه موجودی ابتدایی را نشان می‌دهیم

  const handleSubmit = async () => {
    await closeShift.mutateAsync({ id: shift.id, countedCash: countedNum, note: note || undefined })
    setCounted('')
    setNote('')
    onOpenChange(false)
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-sm">
        <AlertDialogHeader>
          <AlertDialogTitle>بستن شیفت</AlertDialogTitle>
          <AlertDialogDescription>
            موجودی ابتدایی این شیفت: <strong>{formatToman(shift.openingCash)}</strong>
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-3 py-2">
          <div>
            <label className="mb-1 block text-sm text-muted-foreground">موجودی شمارش‌شده در کشو (تومان)</label>
            <Input
              type="number"
              min="0"
              step="1000"
              placeholder="0"
              value={counted}
              onChange={(e) => setCounted(e.target.value)}
              autoFocus
            />
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted-foreground">توضیح (در صورت مغایرت اجباری)</label>
            <Textarea
              placeholder="توضیح مغایرت یا یادداشت اختیاری..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
            />
          </div>
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel>انصراف</AlertDialogCancel>
          <Button
            variant="destructive"
            disabled={closeShift.isPending || !counted}
            onClick={handleSubmit}
          >
            {closeShift.isPending ? 'در حال بستن...' : 'بستن شیفت'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
