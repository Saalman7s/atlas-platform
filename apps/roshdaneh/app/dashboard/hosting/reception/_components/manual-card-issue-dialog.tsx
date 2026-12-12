// Source: apps/mizban/app/dashboard/gate/_components/gate-panel.tsx (الگوی اینپوت اسکن/تایپ + Enter)
'use client'

import { useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogBody, DialogFooter } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Alert, AlertDescription } from '@atlas/ui'
import { useAssignManualCard } from '@/bonyad/hooks/use-reception'

type Candidate = { id: string; firstName: string; lastName: string }
type CardInfo = { number: number; status: string }

export function ManualCardIssueDialog({
  open,
  onOpenChange,
  candidates,
  onAssigned,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  candidates: Candidate[]
  onAssigned: (personId: string, card: CardInfo) => void
}) {
  const qc = useQueryClient()
  const inputRef = useRef<HTMLInputElement>(null)
  const [index, setIndex] = useState(0)
  const [queue, setQueue] = useState<Candidate[]>(candidates)
  const [cardNumber, setCardNumber] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [lastSuccess, setLastSuccess] = useState<string | null>(null)
  const [prevOpen, setPrevOpen] = useState(open)
  const assignManualCard = useAssignManualCard()

  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) {
      setIndex(0)
      setQueue(candidates)
      setCardNumber('')
      setError(null)
      setLastSuccess(null)
      focusInput()
    }
  }

  function focusInput() {
    requestAnimationFrame(() => inputRef.current?.focus())
  }

  function handleClose(o: boolean) {
    if (!o) qc.invalidateQueries({ queryKey: ['reception'] })
    onOpenChange(o)
  }

  const current = queue[index]
  const done = index >= queue.length

  async function submit() {
    if (!current || !cardNumber) return
    const parsed = Number(cardNumber)
    if (!Number.isInteger(parsed) || parsed <= 0) {
      setError('شماره کارت نامعتبر است')
      return
    }
    setError(null)
    try {
      const res = await assignManualCard.mutateAsync({ personId: current.id, cardNumber: parsed })
      const card: CardInfo = res.data
      onAssigned(current.id, card)
      setLastSuccess(`کارت #${card.number} → ${current.firstName} ${current.lastName}`)
      setCardNumber('')
      setIndex((i) => i + 1)
      focusInput()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطا در تخصیص کارت')
      setCardNumber('')
      focusInput()
    }
  }

  function skip() {
    setError(null)
    setCardNumber('')
    setIndex((i) => i + 1)
    focusInput()
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>صدور دستی کارت</DialogTitle>
          {!done && current && (
            <DialogDescription>
              نفر {index + 1} از {queue.length} — {current.firstName} {current.lastName}
            </DialogDescription>
          )}
        </DialogHeader>
        <DialogBody className="space-y-3">
          {done ? (
            <Alert variant="success">
              <AlertDescription>همه‌ی افراد این گروه کارت گرفتند</AlertDescription>
            </Alert>
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor="manualCardNumber">شماره کارتی که الان روی میز است</Label>
              <Input
                id="manualCardNumber"
                ref={inputRef}
                autoFocus
                inputMode="numeric"
                placeholder="اسکن یا تایپ شماره کارت"
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value.replace(/\D/g, ''))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    submit()
                  }
                }}
                disabled={assignManualCard.isPending}
              />
              {error && <p className="text-destructive text-xs">{error}</p>}
            </div>
          )}
          {lastSuccess && (
            <Alert variant="success">
              <AlertDescription>{lastSuccess}</AlertDescription>
            </Alert>
          )}
        </DialogBody>
        <DialogFooter>
          {done ? (
            <Button onClick={() => handleClose(false)}>پایان</Button>
          ) : (
            <Button type="button" variant="outline" onClick={skip}>
              رد کردن این نفر
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
