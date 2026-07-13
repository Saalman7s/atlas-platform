'use client'

// Source: OTP segmented input pattern — vendor/metronic/metronic-tailwind-react-demos/components/ui/input-otp.tsx
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@atlas/ui'
import { Alert, AlertIcon, AlertDescription } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@atlas/ui'

const STORAGE_KEY = 'etebar-personnel-signup'
const RESEND_SECONDS = 120

interface SignupState {
  personnelId: string
  mobile: string
  firstName: string
  lastName: string
  organizationName: string
}

export default function PersonnelSignupStep2() {
  const router = useRouter()
  const [state, setState] = useState<SignupState | null>(null)
  const [otpCode, setOtpCode] = useState('')
  const [error, setError] = useState('')
  const [resending, setResending] = useState(false)
  const [countdown, setCountdown] = useState(RESEND_SECONDS)
  const submittedRef = useRef(false)

  useEffect(() => {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) {
      router.replace('/register/personnel/step-1')
      return
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from sessionStorage
    setState(JSON.parse(raw))
  }, [router])

  useEffect(() => {
    if (countdown <= 0) return
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000)
    return () => clearTimeout(timer)
  }, [countdown])

  async function handleResend() {
    if (!state) return
    setResending(true)
    setError('')
    try {
      const res = await fetch('/api/auth/personnel/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ personnelId: state.personnelId, mobile: state.mobile }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setError(data.error ?? 'خطا در ارسال مجدد کد')
      } else {
        setOtpCode('')
        submittedRef.current = false
        setCountdown(RESEND_SECONDS)
      }
    } finally {
      setResending(false)
    }
  }

  function goToStep3(code: string) {
    if (!/^\d{6}$/.test(code)) {
      setError('کد تایید باید ۶ رقم باشد')
      return
    }
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, otpCode: code }))
    router.push('/register/personnel/step-3')
  }

  useEffect(() => {
    if (otpCode.length === 6 && !submittedRef.current) {
      submittedRef.current = true
      goToStep3(otpCode)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- goToStep3 closes over state; re-running on state change is not desired here
  }, [otpCode])

  function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    goToStep3(otpCode)
  }

  function formatCountdown() {
    const minutes = Math.floor(countdown / 60)
    const seconds = countdown % 60
    return `${minutes}:${seconds.toString().padStart(2, '0')}`
  }

  if (!state) return null

  return (
    <div className="block w-full space-y-5">
      <div className="space-y-1.5 pb-3">
        <h1 className="text-2xl font-semibold tracking-tight text-center">تایید شماره موبایل</h1>
        <p className="text-muted-foreground text-sm text-center">
          کد ۶ رقمی ارسال‌شده به{' '}
          <span className="font-semibold" dir="ltr">{state.mobile}</span>{' '}
          را وارد کنید
        </p>
      </div>

      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertIcon><KeenIcon icon="information-2" className="text-base" /></AlertIcon>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <form onSubmit={onSubmit} className="space-y-5">
          <div dir="ltr" className="flex flex-col items-center gap-4">
            <InputOTP
              maxLength={6}
              value={otpCode}
              onChange={(value) => setOtpCode(value.replace(/\D/g, ''))}
              autoFocus
            >
              <InputOTPGroup>
                <InputOTPSlot index={0} />
                <InputOTPSlot index={1} />
                <InputOTPSlot index={2} />
                <InputOTPSlot index={3} />
                <InputOTPSlot index={4} />
                <InputOTPSlot index={5} />
              </InputOTPGroup>
            </InputOTP>

            <p className="text-sm text-muted-foreground">
              {countdown <= 0 ? (
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resending}
                  className="text-primary hover:underline font-semibold disabled:opacity-50"
                >
                  {resending ? 'در حال ارسال...' : 'ارسال مجدد کد'}
                </button>
              ) : (
                <>
                  ارسال مجدد کد تا{' '}
                  <span className="font-semibold" dir="ltr">{formatCountdown()}</span>
                </>
              )}
            </p>
          </div>

          <Button type="submit" variant="primary" className="w-full" disabled={otpCode.length !== 6}>
            ادامه
          </Button>
      </form>
    </div>
  )
}
