'use client'

// "ارسال پیام" — card ۳۰. Pattern for the step-up retry loop: send →
// `ConsoleStepUpRequiredError` → open `StepUpDialog` (card ۲۹'s own
// component, imported read-only from `../_security`) → `onUnlocked` →
// resend the SAME input, once, automatically.
import { useState } from 'react'
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Textarea } from '@atlas/ui'
import { StepUpDialog } from '../_security/step-up-dialog'
import type { ConsoleVerbClass } from '../_security/hooks'
import { consoleActionStrings as t } from './strings'
import { useSendConsoleMessageAction, ConsoleStepUpRequiredError, type SendMessageResult } from './hooks'

export interface MessageDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  station: string
  short: string
  targetName: string
  instance?: string
}

export function MessageDialog({ open, onOpenChange, station, short, targetName, instance }: MessageDialogProps) {
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<SendMessageResult | null>(null)
  const [stepUp, setStepUp] = useState<ConsoleVerbClass | null>(null)

  const mutation = useSendConsoleMessageAction()

  function reset() {
    setText('')
    setError(null)
    setResult(null)
    setStepUp(null)
  }

  function send() {
    setError(null)
    setResult(null)
    mutation.mutate(
      { station, short, text, instance },
      {
        onSuccess: (data) => setResult(data),
        onError: (err) => {
          if (err instanceof ConsoleStepUpRequiredError) {
            setStepUp(err.verbClass)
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
            <DialogTitle>{t.messageTitle}</DialogTitle>
            <DialogDescription dir="auto">
              {t.messageDescription} — {targetName}
            </DialogDescription>
          </DialogHeader>

          <Textarea
            dir="auto"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t.messagePlaceholder}
            rows={4}
            autoFocus
          />

          {error && <p className="text-sm text-destructive">{error}</p>}
          {result && (
            <p className={`text-sm ${result.delivered ? 'text-emerald-600' : 'text-amber-600'}`}>
              {result.delivered ? t.messageDelivered : t.messageNotDelivered}
            </p>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              {t.cancel}
            </Button>
            <Button onClick={send} disabled={mutation.isPending || !text.trim()}>
              {mutation.isPending ? t.sending : t.send}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <StepUpDialog
        open={stepUp !== null}
        onOpenChange={(next) => !next && setStepUp(null)}
        verbClass={stepUp ?? 'write'}
        onUnlocked={() => {
          setStepUp(null)
          send()
        }}
      />
    </>
  )
}
