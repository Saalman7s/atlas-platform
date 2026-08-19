'use client'

// Source: apps/etebar/app/(auth)/reset-password/page.tsx
import { Suspense, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Alert, AlertIcon, AlertDescription } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@atlas/ui'

type Step = 'mobile' | 'confirm' | 'otp' | 'password'
const RESEND_SECONDS = 120

function ResetPasswordContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const mobileFromUrl = searchParams.get('mobile') ?? ''

  const [step, setStep] = useState<Step>(mobileFromUrl ? 'confirm' : 'mobile')
  const [mobile, setMobile] = useState(mobileFromUrl)
  const [resetToken, setResetToken] = useState('')
  const [otpCode, setOtpCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)
  const [countdown, setCountdown] = useState(RESEND_SECONDS)
  const submittedRef = useRef(false)

  useEffect(() => {
    if (step !== 'otp' || countdown <= 0) return
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000)
    return () => clearTimeout(timer)
  }, [step, countdown])

  async function sendOtp(m: string) {
    const res = await fetch('/api/auth/password/forgot/send-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobile: m }),
    })
    const data = await res.json()
    if (!res.ok || !data.success) throw new Error(data.error ?? 'خطا در ارسال کد تایید')
  }

  async function onMobileSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!/^09\d{9}$/.test(mobile)) {
      setError('شماره موبایل باید با ۰۹ شروع شود و ۱۱ رقم باشد')
      return
    }
    await startOtp(mobile)
  }

  async function startOtp(m: string) {
    setLoading(true)
    setError('')
    try {
      await sendOtp(m)
      submittedRef.current = false
      setOtpCode('')
      setCountdown(RESEND_SECONDS)
      setStep('otp')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'خطای سرور — لطفاً دوباره تلاش کنید')
    } finally {
      setLoading(false)
    }
  }

  async function verifyOtp(code: string) {
    setError('')
    setLoading(true)
    try {
      const res = await fetch('/api/auth/password/forgot/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile, otpCode: code }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setError(data.error ?? 'کد تایید نامعتبر است')
        setOtpCode('')
        submittedRef.current = false
        return
      }
      setResetToken(data.resetToken)
      setStep('password')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (step === 'otp' && otpCode.length === 6 && !submittedRef.current) {
      submittedRef.current = true
      verifyOtp(otpCode)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- verifyOtp closes over mobile; re-running on its change is not desired
  }, [otpCode, step])

  async function handleResend() {
    setResending(true)
    setError('')
    try {
      await sendOtp(mobile)
      setOtpCode('')
      submittedRef.current = false
      setCountdown(RESEND_SECONDS)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'خطا در ارسال مجدد کد')
    } finally {
      setResending(false)
    }
  }

  async function onPasswordSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (newPassword.length < 8 || !/[A-Z]/.test(newPassword) || !/[a-z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      setError('رمز عبور باید حداقل ۸ کاراکتر و شامل حرف بزرگ، حرف کوچک و عدد باشد')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('رمز عبور و تکرار آن یکسان نیستند')
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/auth/password/forgot/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile, resetToken, password: newPassword }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setError(data.error ?? 'خطا در تغییر رمز عبور')
        return
      }
      router.push('/login')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'خطای سرور — لطفاً دوباره تلاش کنید')
    } finally {
      setLoading(false)
    }
  }

  function formatCountdown() {
    const minutes = Math.floor(countdown / 60)
    const seconds = countdown % 60
    return `${minutes}:${seconds.toString().padStart(2, '0')}`
  }

  return (
    <div className="block w-full space-y-5">
      <div className="space-y-1.5 pb-3">
        <h1 className="text-2xl font-semibold tracking-tight text-center">فراموشی رمز عبور</h1>
        <p className="text-muted-foreground text-sm text-center">
          {step === 'mobile' && 'شماره موبایل خود را وارد کنید'}
          {step === 'confirm' && (
            <>
              کد تایید به شماره{' '}
              <span className="font-semibold" dir="ltr">{mobile}</span>{' '}
              ارسال می‌شود
            </>
          )}
          {step === 'otp' && (
            <>
              کد ۶ رقمی ارسال‌شده به{' '}
              <span className="font-semibold" dir="ltr">{mobile}</span>
            </>
          )}
          {step === 'password' && 'رمز عبور جدید خود را وارد کنید'}
        </p>
      </div>

      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertIcon><KeenIcon icon="information-2" className="text-base" /></AlertIcon>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {step === 'mobile' && (
        <form onSubmit={onMobileSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="mobile" variant="primary">شماره موبایل</Label>
            <Input
              id="mobile"
              value={mobile}
              onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 11))}
              maxLength={11}
              inputMode="numeric"
              dir="ltr"
              placeholder="09xxxxxxxxx"
              className="text-left"
              autoFocus
              required
            />
          </div>
          <Button type="submit" variant="primary" className="w-full" disabled={loading}>
            {loading ? 'در حال ارسال...' : 'ارسال کد تایید'}
          </Button>
          <Button variant="ghost" className="w-full" asChild>
            <Link href="/login">بازگشت به ورود</Link>
          </Button>
        </form>
      )}

      {step === 'confirm' && (
        <div className="space-y-4">
          <Button
            type="button"
            variant="primary"
            className="w-full"
            disabled={loading}
            onClick={() => startOtp(mobile)}
          >
            {loading ? 'در حال ارسال...' : 'ارسال کد تایید'}
          </Button>
          <Button variant="ghost" className="w-full" asChild>
            <Link href="/login">بازگشت به ورود</Link>
          </Button>
        </div>
      )}

      {step === 'otp' && (
        <div className="space-y-5">
          <div dir="ltr" className="flex flex-col items-center gap-4">
            <InputOTP maxLength={6} value={otpCode} onChange={(v) => setOtpCode(v.replace(/\D/g, ''))} autoFocus disabled={loading}>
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

          <Button type="button" variant="ghost" className="w-full" onClick={() => setStep(mobileFromUrl ? 'confirm' : 'mobile')}>
            بازگشت
          </Button>
        </div>
      )}

      {step === 'password' && (
        <form onSubmit={onPasswordSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="newPassword" variant="primary">رمز عبور جدید</Label>
            <Input
              id="newPassword"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              dir="ltr"
              className="text-left"
              placeholder="••••••••"
              autoFocus
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="confirmPassword" variant="primary">تکرار رمز عبور</Label>
            <Input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              dir="ltr"
              className="text-left"
              placeholder="••••••••"
              required
            />
          </div>
          <p className="text-xs text-muted-foreground">
            حداقل ۸ کاراکتر، شامل حرف بزرگ، حرف کوچک و عدد
          </p>
          <Button type="submit" variant="primary" className="w-full" disabled={loading}>
            {loading ? 'در حال ثبت...' : 'تغییر رمز عبور'}
          </Button>
        </form>
      )}
    </div>
  )
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="w-full p-8 flex flex-col items-center gap-4">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <ResetPasswordContent />
    </Suspense>
  )
}
