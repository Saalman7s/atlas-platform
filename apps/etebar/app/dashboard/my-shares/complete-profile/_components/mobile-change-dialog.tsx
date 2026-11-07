'use client'

// dialog دو مرحله‌ای «تغییر شماره موبایل» — شاهکار + OTP شمارهٔ جدید (IDENTITY_VERIFICATION.md §۷.۶)
import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { signOut } from 'next-auth/react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Checkbox } from '@atlas/ui'
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@atlas/ui'
import { Alert, AlertIcon, AlertDescription } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { useTranslation } from '@/hooks/useTranslation'
import { toLatinDigits } from '@atlas/kyc/utils'

const MOBILE_REGEX = /^09\d{9}$/

export function MobileChangeDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation()
  const [step, setStep] = useState<'start' | 'otp'>('start')
  const [newMobile, setNewMobile] = useState('')
  const [consent, setConsent] = useState(false)
  const [otpCode, setOtpCode] = useState('')
  const [error, setError] = useState('')

  const start = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/personnel/me/mobile-change/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newMobile, consent }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) throw new Error(data.message || data.error || t('identity.outcomes.GENERIC'))
      return data
    },
    onSuccess: () => {
      setError('')
      setOtpCode('')
      setStep('otp')
    },
    onError: (e: Error) => setError(e.message),
  })

  const confirm = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/personnel/me/mobile-change/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newMobile, otpCode }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) throw new Error(data.message || data.error || t('identity.outcomes.GENERIC'))
      return data
    },
    onSuccess: async () => {
      toast.success(t('identity.mobileChange.success'))
      await signOut({ callbackUrl: '/login?reason=mobile-changed' })
    },
    onError: (e: Error) => setError(e.message),
  })

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent data-testid="mobile-change-dialog">
        <DialogHeader>
          <DialogTitle>{step === 'start' ? t('identity.mobileChange.step1Title') : t('identity.mobileChange.step2Title')}</DialogTitle>
        </DialogHeader>
        <DialogBody className="space-y-4">
          {error && (
            <Alert variant="destructive" data-testid="mobile-change-error">
              <AlertIcon><KeenIcon icon="information-2" className="text-base" /></AlertIcon>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          {step === 'start' ? (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="newMobile" variant="primary">{t('identity.mobileChange.newMobile')}</Label>
                <Input
                  id="newMobile"
                  value={newMobile}
                  onChange={(e) => setNewMobile(toLatinDigits(e.target.value).replace(/\D/g, '').slice(0, 11))}
                  dir="ltr"
                  className="text-left"
                  placeholder="09xxxxxxxxx"
                  data-testid="mobile-change-new-number"
                />
              </div>
              <label className="flex items-start gap-2 text-sm cursor-pointer">
                <Checkbox checked={consent} onCheckedChange={(v) => setConsent(v === true)} className="mt-0.5" data-testid="mobile-change-consent" />
                <span>{t('identity.consent.label')}</span>
              </label>
            </>
          ) : (
            <div dir="ltr" className="flex flex-col items-center gap-3">
              <p className="text-sm text-muted-foreground" dir="rtl">
                {t('identity.mobileChange.otpHint', { mobile: newMobile })}
              </p>
              <InputOTP maxLength={6} value={otpCode} onChange={(v) => setOtpCode(v.replace(/\D/g, ''))} autoFocus>
                <InputOTPGroup>
                  <InputOTPSlot index={0} />
                  <InputOTPSlot index={1} />
                  <InputOTPSlot index={2} />
                  <InputOTPSlot index={3} />
                  <InputOTPSlot index={4} />
                  <InputOTPSlot index={5} />
                </InputOTPGroup>
              </InputOTP>
            </div>
          )}
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>انصراف</Button>
          {step === 'start' ? (
            <Button
              variant="primary"
              disabled={!MOBILE_REGEX.test(newMobile) || !consent || start.isPending}
              onClick={() => start.mutate()}
              data-testid="mobile-change-send"
            >
              {start.isPending ? t('identity.mobileChange.sending') : t('identity.mobileChange.sendButton')}
            </Button>
          ) : (
            <Button
              variant="primary"
              disabled={otpCode.length !== 6 || confirm.isPending}
              onClick={() => confirm.mutate()}
              data-testid="mobile-change-confirm"
            >
              {confirm.isPending ? t('identity.mobileChange.confirming') : t('identity.mobileChange.confirmButton')}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
