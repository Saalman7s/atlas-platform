'use client'

// "توقف سشن" — card ۳۰, T9 (DESIGN.md §۳): two-step confirmation — this
// dialog shows the session's NAME and STATE (never just an id) and, if
// `state === 'working'`, a second explicit checkbox before the stop button
// even becomes enabled. Pattern: `apps/mizban/.../delete-user-dialog.tsx`
// (destructive confirm dialog shape), extended with the working-session
// second gate this card's own T9 requires that mizban's dialog doesn't need.
import { useState } from 'react'
import { Button, Checkbox, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Label } from '@atlas/ui'
import { StepUpDialog } from '../_security/step-up-dialog'
import type { ConsoleVerbClass } from '../_security/hooks'
import { consoleActionStrings as t } from './strings'
import { useStopConsoleSessionAction, ConsoleStepUpRequiredError, ConsoleSessionWorkingError } from './hooks'

export interface StopDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  station: string
  short: string
  name: string
  state: string
  instance?: string
}

export function StopDialog({ open, onOpenChange, station, short, name, state, instance }: StopDialogProps) {
  const [confirmWorking, setConfirmWorking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [stepUp, setStepUp] = useState<ConsoleVerbClass | null>(null)
  const [done, setDone] = useState(false)

  const mutation = useStopConsoleSessionAction()
  const isWorking = state === 'working'

  function reset() {
    setConfirmWorking(false)
    setError(null)
    setStepUp(null)
    setDone(false)
  }

  function stop() {
    setError(null)
    mutation.mutate(
      { station, short, confirmWorking, instance },
      {
        onSuccess: () => setDone(true),
        onError: (err) => {
          if (err instanceof ConsoleStepUpRequiredError) {
            setStepUp(err.verbClass)
            return
          }
          if (err instanceof ConsoleSessionWorkingError) {
            // 🔴 Never auto-retry here: the human must explicitly tick
            // "می‌دانم در حال کار است" themselves, every time.
            setError(t.stopWorkingWarning)
            return
          }
          setError(err instanceof Error ? err.message : t.genericError)
        },
      }
    )
  }

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          onOpenChange(next)
          if (!next) reset()
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t.stopTitle}</DialogTitle>
            <DialogDescription dir="auto">{t.stopConfirm(name, state)}</DialogDescription>
          </DialogHeader>

          {isWorking && (
            <div className="flex items-center gap-2">
              <Checkbox id="confirm-working" checked={confirmWorking} onCheckedChange={(v) => setConfirmWorking(v === true)} />
              <Label htmlFor="confirm-working" dir="auto">
                {t.confirmWorkingLabel}
              </Label>
            </div>
          )}

          {error && <p className="text-sm text-destructive">{error}</p>}
          {done && <p className="text-sm text-emerald-600">{t.stopped}</p>}

          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              {t.cancel}
            </Button>
            <Button variant="destructive" onClick={stop} disabled={mutation.isPending || done || (isWorking && !confirmWorking)}>
              {mutation.isPending ? t.stopping : t.stopButton}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <StepUpDialog
        open={stepUp !== null}
        onOpenChange={(next) => !next && setStepUp(null)}
        verbClass={stepUp ?? 'destructive'}
        onUnlocked={() => {
          setStepUp(null)
          stop()
        }}
      />
    </>
  )
}
