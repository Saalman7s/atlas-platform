// دیالوگ step-up کنسول — DESIGN.md §۱ تصمیم ۵–۶: عامل دوم پیامکی + pin دستگاه.
// کارت ۲۹ این را می‌سازد؛ کارت ۲۸ (dashboard/console minus _security/_actions)
// آن را در جایی که فعل نوشتن لازم است صدا می‌زند (prop واحد: verbClass).
'use client'

import { useState } from 'react'
import { Button, Input, Label } from '@atlas/ui'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@atlas/ui'
import { consoleSecurityStrings as t } from './strings'
import { useSendConsoleCode, useVerifyConsoleCode } from './hooks'
import type { ConsoleVerbClass } from './hooks'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  verbClass: ConsoleVerbClass
  onUnlocked: () => void
}

export function StepUpDialog({ open, onOpenChange, verbClass, onUnlocked }: Props) {
  const [step, setStep] = useState<'request' | 'verify'>('request')
  const [code, setCode] = useState('')
  const [deviceLabel, setDeviceLabel] = useState('')
  const [error, setError] = useState<string | null>(null)

  const sendMutation = useSendConsoleCode()
  const verifyMutation = useVerifyConsoleCode()

  function reset() {
    setStep('request')
    setCode('')
    setDeviceLabel('')
    setError(null)
  }

  function handleSend() {
    setError(null)
    sendMutation.mutate(undefined, {
      onSuccess: () => setStep('verify'),
      onError: (err) => setError(err instanceof Error ? err.message : t.genericError),
    })
  }

  function handleVerify() {
    setError(null)
    verifyMutation.mutate(
      { code, verbClass, deviceLabel: deviceLabel.trim() || undefined },
      {
        onSuccess: () => {
          onUnlocked()
          onOpenChange(false)
          reset()
        },
        onError: (err) => {
          const message = err instanceof Error ? err.message : t.genericError
          setError(message === 'rate-limited' ? t.rateLimited : message)
        },
      }
    )
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next)
        if (!next) reset()
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.title}</DialogTitle>
          <DialogDescription>{t.description}</DialogDescription>
        </DialogHeader>

        {step === 'request' && (
          <div className="space-y-3">
            <Label htmlFor="console-device-label">{t.deviceLabelPlaceholder}</Label>
            <Input
              id="console-device-label"
              value={deviceLabel}
              onChange={(e) => setDeviceLabel(e.target.value)}
              placeholder={t.deviceLabelPlaceholder}
            />
          </div>
        )}

        {step === 'verify' && (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">{t.codeSent}</p>
            <Label htmlFor="console-otp-code">{t.codePlaceholder}</Label>
            <Input
              id="console-otp-code"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder={t.codePlaceholder}
              inputMode="numeric"
              maxLength={6}
              autoFocus
            />
          </div>
        )}

        {error && <p className="text-sm text-destructive">{error}</p>}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t.cancel}
          </Button>
          {step === 'request' && (
            <Button onClick={handleSend} disabled={sendMutation.isPending}>
              {t.sendCode}
            </Button>
          )}
          {step === 'verify' && (
            <Button onClick={handleVerify} disabled={verifyMutation.isPending || code.length !== 6}>
              {t.verify}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
