'use client'
// Source: apps/etebar/app/dashboard/personnel/_components/delete-dialog.tsx — الگوی dialog با تأیید

import { useState } from 'react'
import { Button } from '@atlas/ui'

interface RejectDialogProps {
  id: string
  name: string
  onClose: () => void
  onConfirm: (id: string, note: string) => Promise<void>
  isPending: boolean
}

export function RejectDialog({ id, name, onClose, onConfirm, isPending }: RejectDialogProps) {
  const [note, setNote] = useState('')
  const noteEmpty = note.trim() === ''

  async function handleConfirm() {
    if (noteEmpty) return
    await onConfirm(id, note.trim())
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div
        className="bg-background rounded-xl shadow-xl p-6 w-full max-w-sm mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-lg font-bold mb-2">رد ثبت‌نام</h3>
        <p className="text-muted-foreground text-sm mb-4">
          ثبت‌نام <strong>{name}</strong> رد می‌شود. یادداشت رد الزامی است؛ در صفحهٔ ورود به متقاضی نشان داده می‌شود.
        </p>
        <textarea
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary mb-4"
          rows={3}
          placeholder="دلیل رد ثبت‌نام را بنویسید..."
          value={note}
          onChange={(e) => setNote(e.target.value)}
          disabled={isPending}
          dir="rtl"
        />
        <div className="flex gap-3 justify-end">
          <Button variant="outline" onClick={onClose} disabled={isPending}>
            انصراف
          </Button>
          <Button
            variant="destructive"
            onClick={handleConfirm}
            disabled={isPending || noteEmpty}
          >
            {isPending ? 'در حال رد کردن...' : 'رد ثبت‌نام'}
          </Button>
        </div>
      </div>
    </div>
  )
}
