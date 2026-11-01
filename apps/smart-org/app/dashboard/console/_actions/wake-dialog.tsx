'use client'

// "بیدار کردن سشن" — card ۴۸, DESIGN.md §۳ T9's pattern extended for a
// non-destructive verb: show the session's NAME, STATION, STATE and a
// shortened `cwd` (never just an id), one explanatory sentence ("همان
// شناسه، همان تاریخچه"), and — only when the upstream service actually
// asks for it (409 `needs_confirmation`, never shown up front) — the
// "می‌دانم پروسه‌ای ندارد" checkbox before a retry. Pattern:
// `stop-dialog.tsx` (two-step confirm shape), `successor-dialog.tsx`
// (step-up wiring).
import { useState } from 'react'
import { Button, Checkbox, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Label } from '@atlas/ui'
import { StepUpDialog } from '../_security/step-up-dialog'
import type { ConsoleVerbClass } from '../_security/hooks'
import { consoleActionStrings as t } from './strings'
import { useWakeConsoleSessionAction, ConsoleStepUpRequiredError, ConsoleWakeNeedsConfirmationError } from './hooks'

export interface WakeDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  station: string
  short: string
  name: string
  state: string
  cwd: string
  instance?: string
}

export function WakeDialog({ open, onOpenChange, station, short, name, state, cwd, instance }: WakeDialogProps) {
  const [needsConfirm, setNeedsConfirm] = useState(false)
  const [confirmNoProcess, setConfirmNoProcess] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [stepUp, setStepUp] = useState<ConsoleVerbClass | null>(null)
  const [result, setResult] = useState<{ woken: boolean } | null>(null)

  const mutation = useWakeConsoleSessionAction()

  function reset() {
    setNeedsConfirm(false)
    setConfirmNoProcess(false)
    setError(null)
    setStepUp(null)
    setResult(null)
  }

  function wake() {
    setError(null)
    mutation.mutate(
      { station, short, confirmNoProcess, instance },
      {
        onSuccess: (data) => setResult({ woken: data.woken }),
        onError: (err) => {
          if (err instanceof ConsoleStepUpRequiredError) {
            setStepUp(err.verbClass)
            return
          }
          if (err instanceof ConsoleWakeNeedsConfirmationError) {
            // 🔴 Never auto-retry with `confirmNoProcess: true` here: the
            // human must explicitly tick the box themselves, every time —
            // same posture `stop-dialog.tsx` has for "working".
            setNeedsConfirm(true)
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
            <DialogTitle>{t.wakeTitle}</DialogTitle>
            <DialogDescription dir="auto">{t.wakeConfirm(name, station, state, cwd)}</DialogDescription>
          </DialogHeader>

          <p dir="auto" className="text-xs text-muted-foreground">
            {t.wakeDescription}
          </p>

          {needsConfirm && (
            <div className="flex items-center gap-2">
              <Checkbox
                id="confirm-no-process"
                checked={confirmNoProcess}
                onCheckedChange={(v) => setConfirmNoProcess(v === true)}
              />
              <Label htmlFor="confirm-no-process" dir="auto">
                {t.confirmNoProcessLabel}
              </Label>
            </div>
          )}

          {error && <p dir="auto" className="text-sm text-destructive">{error}</p>}
          {result && (
            <p dir="auto" className={`text-sm ${result.woken ? 'text-emerald-600' : 'text-amber-600'}`}>
              {result.woken ? t.woken : t.wokenNoEvidence}
            </p>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              {t.cancel}
            </Button>
            <Button onClick={wake} disabled={mutation.isPending || !!result || (needsConfirm && !confirmNoProcess)}>
              {mutation.isPending ? t.waking : t.wakeButton}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <StepUpDialog
        open={stepUp !== null}
        onOpenChange={(next) => !next && setStepUp(null)}
        verbClass={stepUp ?? 'spawn'}
        onUnlocked={() => {
          setStepUp(null)
          wake()
        }}
      />
    </>
  )
}
