'use client'

import { useState } from 'react'
import { Button, Input } from '@atlas/ui'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@atlas/ui'
import { useMoney } from '@/hooks/use-money'
import { useOpenShift } from '../hooks/use-shifts'

interface Props {
  open: boolean
  onOpenChange: (v: boolean) => void
}

export function OpenShiftDialog({ open, onOpenChange }: Props) {
  const { parseMoneyInput, rialEquivalentHint, unitLabel } = useMoney()
  const [cash, setCash] = useState('')
  const openShift = useOpenShift()

  // 🔴 `Shift.openingCash` ریال ذخیره می‌شود؛ وقتی «نمایش تومان» روشن است کاربر تومان
  // تایپ می‌کند، پس ورودی باید از parseMoneyInput واحد-آگاه بگذرد نه parseInt خام
  // (PACK §«۴»؛ زیر حالت ریال نتیجه عیناً همان parseInt قبلی است).
  const cashRial = parseMoneyInput(cash) ?? 0
  const cashHint = rialEquivalentHint(cashRial)

  const handleSubmit = async () => {
    await openShift.mutateAsync(cashRial)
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
          <label className="mb-1 block text-sm text-muted-foreground">موجودی اولیهٔ کشو ({unitLabel})</label>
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
          {/* OQ-9 = ب — معادل ریالی زیر فیلد؛ در حالت ریال `null` و چیزی رندر نمی‌شود. */}
          {cashHint && <p className="mt-1 text-xs text-muted-foreground">{cashHint}</p>}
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
