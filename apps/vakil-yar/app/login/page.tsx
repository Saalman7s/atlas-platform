'use client'

// Source: apps/etebar/app/(auth)/login/page.tsx — بدون قدم «choose-type» (ثبت‌نام عمومی
// پرسنل/فروشگاه در این اپ نیست؛ کاربران از طریق seed یا پنل سرپرست ساخته می‌شوند).
// OTP پیش‌فرض است، رمز عبور فقط جایگزین برای زمان قطعی سرویس پیامک.
import { useEffect, useRef, useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Alert, AlertIcon, AlertDescription } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@atlas/ui'

type Step = 'mobile' | 'not-found' | 'otp' | 'password'
const RESEND_SECONDS = 120

export default function LoginPage() {
  const router = useRouter()
  const [step, setStep] = useState<Step>('mobile')
  const [mobile, setMobile] = useState('')
  const [hasPassword, setHasPassword] = useState(false)
  const [otpCode, setOtpCode] = useState('')
  const [password, setPassword] = useState('')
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
    const res = await fetch('/api/auth/login-otp/send', {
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
    setLoading(true)
    try {
      const res = await fetch('/api/auth/identify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setError(data.error ?? 'خطا در بررسی شماره موبایل')
        return
      }

      if (!data.exists) {
        setStep('not-found')
        return
      }

      setHasPassword(!!data.hasPassword)
      try {
        await sendOtp(mobile)
        submittedRef.current = false
        setOtpCode('')
        setCountdown(RESEND_SECONDS)
        setStep('otp')
      } catch (otpErr: unknown) {
        // برای کاربر بدون Tenant (مثلاً مدیر پلتفرم) ارسال OTP اصولاً معنا ندارد — اگر
        // رمز عبور دارد، مستقیم به آن مرحله برو به‌جای نمایش خطا. رجوع به کامنت بالای فایل.
        if (data.hasPassword) {
          setError('')
          setStep('password')
        } else {
          throw otpErr
        }
      }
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
      const result = await signIn('otp', { mobile, code, redirect: false })
      if (result?.error) {
        setError(result.error || 'کد تایید نامعتبر است')
        setOtpCode('')
        submittedRef.current = false
        return
      }
      router.push('/dashboard')
      router.refresh()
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
    setLoading(true)
    try {
      const result = await signIn('password', { mobile, password, redirect: false })
      if (result?.error) {
        setError(result.error || 'رمز عبور اشتباه است')
        setPassword('')
        return
      }
      router.push('/dashboard')
      router.refresh()
    } finally {
      setLoading(false)
    }
  }

  function backToMobile() {
    setStep('mobile')
    setError('')
    setOtpCode('')
    setPassword('')
    submittedRef.current = false
  }

  function formatCountdown() {
    const minutes = Math.floor(countdown / 60)
    const seconds = countdown % 60
    return `${minutes}:${seconds.toString().padStart(2, '0')}`
  }

  return (
    <div className="block w-full space-y-5">
      <div className="space-y-1.5 pb-3">
        <h1 className="text-2xl font-semibold tracking-tight text-center">ورود به سامانه</h1>
        <p className="text-muted-foreground text-sm text-center">
          {step === 'mobile' && 'شماره موبایل خود را وارد کنید'}
          {step === 'not-found' && 'این شماره در سامانه یافت نشد'}
          {step === 'otp' && (
            <>
              کد ۶ رقمی ارسال‌شده به{' '}
              <span className="font-semibold" dir="ltr">{mobile}</span>
            </>
          )}
          {step === 'password' && (
            <>
              ورود با رمز عبور —{' '}
              <span className="font-semibold" dir="ltr">{mobile}</span>
            </>
          )}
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
            {loading ? 'در حال بررسی...' : 'ادامه'}
          </Button>
          <div className="text-center">
            <Link href="/reset-password" className="text-sm text-primary hover:underline">
              فراموشی رمز عبور
            </Link>
          </div>
        </form>
      )}

      {step === 'not-found' && (
        <div className="space-y-4">
          <Alert variant="secondary">
            <AlertIcon><KeenIcon icon="information-2" className="text-base" /></AlertIcon>
            <AlertDescription>
              این شماره موبایل در سامانه ثبت نشده — برای عضویت با مدیر مؤسسه‌ی خود تماس بگیرید.
            </AlertDescription>
          </Alert>
          <Button variant="outline" className="w-full" onClick={backToMobile}>
            بازگشت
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

          <div className="flex flex-col gap-2">
            {hasPassword && (
              <Button type="button" variant="outline" className="w-full" onClick={() => { setStep('password'); setError('') }}>
                ورود با رمز عبور
              </Button>
            )}
            <Button type="button" variant="ghost" className="w-full" onClick={backToMobile}>
              بازگشت
            </Button>
          </div>
        </div>
      )}

      {step === 'password' && (
        <form onSubmit={onPasswordSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="password" variant="primary">رمز عبور</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              dir="ltr"
              className="text-left"
              placeholder="••••••••"
              autoFocus
              required
            />
          </div>
          <Button type="submit" variant="primary" className="w-full" disabled={loading}>
            {loading ? 'در حال ورود...' : 'ورود به سامانه'}
          </Button>
          <div className="flex flex-col gap-2">
            <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={loading}
              onClick={async () => {
                setError('')
                setLoading(true)
                try {
                  await sendOtp(mobile)
                  setOtpCode('')
                  submittedRef.current = false
                  setCountdown(RESEND_SECONDS)
                  setStep('otp')
                } catch (err: unknown) {
                  setError(err instanceof Error ? err.message : 'خطا در ارسال کد تایید')
                } finally {
                  setLoading(false)
                }
              }}
            >
              ورود با کد پیامکی
            </Button>
            <Button type="button" variant="ghost" className="w-full" onClick={backToMobile}>
              بازگشت
            </Button>
          </div>
          <div className="text-center">
            <Link href={`/reset-password?mobile=${mobile}`} className="text-sm text-primary hover:underline">
              فراموشی رمز عبور
            </Link>
          </div>
        </form>
      )}
    </div>
  )
}
