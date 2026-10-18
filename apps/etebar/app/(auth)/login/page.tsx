'use client'

// الگو: احراز هویت مبتنی بر شماره موبایل (مثل ~/projects/shaback/frontend/app/(auth)/signin)
// با روال خودمون: OTP پیش‌فرض (رمز عبور فقط جایگزین برای زمان قطعی سرویس پیامک)،
// و اگر شماره پیدا نشد، انتخاب پرسنل/فروشگاه به‌جای فرم آزاد.
import { Suspense, useEffect, useRef, useState } from 'react'
import { signIn, signOut } from 'next-auth/react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Alert, AlertIcon, AlertDescription } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@atlas/ui'
import { AlertContent, AlertTitle } from '@atlas/ui'
import { useTranslation } from '@/hooks/useTranslation'

type Step = 'phone' | 'choose-type' | 'otp' | 'password'
const RESEND_SECONDS = 120

/** Only allow relative same-origin paths — no absolute URLs, no protocol-relative //evil.com */
function isSafeRedirect(url: string): boolean {
  return url.startsWith('/') && !url.startsWith('//') && !/[\\\u0000-\u001f]|%5c/i.test(url)
}

export default function LoginPage() {
  const router = useRouter()
  const [step, setStep] = useState<Step>('phone')
  // Lazy initialiser: read callbackUrl once at mount from window.location — avoids setState-in-effect.
  const [callbackUrl] = useState(() => {
    if (typeof window === 'undefined') return '/dashboard'
    const raw = new URLSearchParams(window.location.search).get('callbackUrl') ?? ''
    return isSafeRedirect(raw) ? raw : '/dashboard'
  })
  const [phone, setPhone] = useState('')
  const [showSupplierNote, setShowSupplierNote] = useState(false)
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

  async function sendOtp(mobile: string) {
    const res = await fetch('/api/auth/login-otp/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: mobile }),
    })
    const data = await res.json()
    if (!res.ok || !data.success) throw new Error(data.error ?? 'خطا در ارسال کد تایید')
  }

  async function onPhoneSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!/^09\d{9}$/.test(phone)) {
      setError('شماره موبایل باید با ۰۹ شروع شود و ۱۱ رقم باشد')
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/auth/identify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setError(data.error ?? 'خطا در بررسی شماره موبایل')
        return
      }

      if (!data.exists) {
        setStep('choose-type')
        return
      }

      setHasPassword(!!data.hasPassword)
      await sendOtp(phone)
      submittedRef.current = false
      setOtpCode('')
      setCountdown(RESEND_SECONDS)
      setStep('otp')
    } catch (err: any) {
      setError(err.message ?? 'خطای سرور — لطفاً دوباره تلاش کنید')
    } finally {
      setLoading(false)
    }
  }

  async function verifyOtp(code: string) {
    setError('')
    setLoading(true)
    try {
      const result = await signIn('otp', { phone, code, redirect: false })
      if (result?.error) {
        let message = 'کد تایید نامعتبر است'
        try {
          message = JSON.parse(result.error).message ?? message
        } catch {}
        setError(message)
        setOtpCode('')
        submittedRef.current = false
        return
      }
      router.push(callbackUrl)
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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- verifyOtp closes over phone; re-running on its change is not desired
  }, [otpCode, step])

  async function handleResend() {
    setResending(true)
    setError('')
    try {
      await sendOtp(phone)
      setOtpCode('')
      submittedRef.current = false
      setCountdown(RESEND_SECONDS)
    } catch (err: any) {
      setError(err.message ?? 'خطا در ارسال مجدد کد')
    } finally {
      setResending(false)
    }
  }

  async function onPasswordSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const result = await signIn('password', { identifier: phone, password, redirect: false })
      if (result?.error) {
        let message = 'رمز عبور اشتباه است'
        try {
          message = JSON.parse(result.error).message ?? message
        } catch {}
        setError(message)
        setPassword('')
        return
      }
      router.push(callbackUrl)
      router.refresh()
    } finally {
      setLoading(false)
    }
  }

  function backToPhone() {
    setStep('phone')
    setError('')
    setOtpCode('')
    setPassword('')
    setShowSupplierNote(false)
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
          {step === 'phone' && 'شماره موبایل خود را وارد کنید'}
          {step === 'choose-type' && 'این شماره در سامانه یافت نشد'}
          {step === 'otp' && (
            <>
              کد ۶ رقمی ارسال‌شده به{' '}
              <span className="font-semibold" dir="ltr">{phone}</span>
            </>
          )}
          {step === 'password' && (
            <>
              ورود با رمز عبور —{' '}
              <span className="font-semibold" dir="ltr">{phone}</span>
            </>
          )}
        </p>
      </div>

      {!error && (
        <Suspense fallback={null}>
          <ForcedLogoutNotice />
        </Suspense>
      )}

      {error && (
        <Alert variant="destructive" className="mb-4" data-testid="login-error">
          <AlertIcon><KeenIcon icon="information-2" className="text-base" /></AlertIcon>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {step === 'phone' && (
        <form onSubmit={onPhoneSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="phone" variant="primary">شماره موبایل</Label>
            <Input
              id="phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 11))}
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

      {step === 'choose-type' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Link
              href={`/register/personnel/step-1?mobile=${phone}&callbackUrl=${encodeURIComponent(callbackUrl)}`}
              className="flex flex-col gap-1 rounded-lg border border-input p-3.5 transition-colors hover:border-primary/50 hover:bg-primary/5"
            >
              <div className="flex items-center justify-center size-9 rounded-full bg-muted">
                <KeenIcon icon="people" className="text-base text-primary" />
              </div>
              <span className="text-sm font-medium mt-1">پرسنل سازمان هستم</span>
              <span className="text-xs text-muted-foreground">ثبت‌نام با کد پرسنلی یا کد ملی</span>
            </Link>
            <Link
              href={`/register/personnel/retired/step-1?mobile=${phone}&callbackUrl=${encodeURIComponent(callbackUrl)}`}
              className="flex flex-col gap-1 rounded-lg border border-input p-3.5 transition-colors hover:border-primary/50 hover:bg-primary/5"
            >
              <div className="flex items-center justify-center size-9 rounded-full bg-muted">
                <KeenIcon icon="medal-star" className="text-base text-primary" />
              </div>
              <span className="text-sm font-medium mt-1">بازنشسته هستم</span>
              <span className="text-xs text-muted-foreground">ثبت‌نام با اطلاعات هویتی</span>
            </Link>
            <button
              type="button"
              onClick={() => setShowSupplierNote(true)}
              className="flex flex-col gap-1 rounded-lg border border-input p-3.5 text-start transition-colors hover:border-primary/50 hover:bg-primary/5"
            >
              <div className="flex items-center justify-center size-9 rounded-full bg-muted">
                <KeenIcon icon="shop" className="text-base text-primary" />
              </div>
              <span className="text-sm font-medium mt-1">فروشگاه هستم</span>
              <span className="text-xs text-muted-foreground">فروشگاه طرف قرارداد</span>
            </button>
          </div>

          {showSupplierNote && (
            <Alert variant="secondary">
              <AlertIcon><KeenIcon icon="information-2" className="text-base" /></AlertIcon>
              <AlertDescription>در حال حاضر، افزودن فروشگاه توسط مدیریت امکان‌پذیر است.</AlertDescription>
            </Alert>
          )}

          <Button variant="outline" className="w-full" onClick={backToPhone}>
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
            <Button type="button" variant="ghost" className="w-full" onClick={backToPhone}>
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
                  await sendOtp(phone)
                  setOtpCode('')
                  submittedRef.current = false
                  setCountdown(RESEND_SECONDS)
                  setStep('otp')
                } catch (err: any) {
                  setError(err.message ?? 'خطا در ارسال کد تایید')
                } finally {
                  setLoading(false)
                }
              }}
            >
              ورود با کد پیامکی
            </Button>
            <Button type="button" variant="ghost" className="w-full" onClick={backToPhone}>
              بازگشت
            </Button>
          </div>
          <div className="text-center">
            <Link href={`/reset-password?phone=${phone}`} className="text-sm text-primary hover:underline">
              فراموشی رمز عبور
            </Link>
          </div>
        </form>
      )}
    </div>
  )
}

/**
 * `/login?reason=absent` از dashboard/layout.tsx: session باز فرد غایب بسته و پیام غیبت (§۷.۲) نشان
 * داده می‌شود. proxy.ts این مسیر را با session باز به داشبورد برنمی‌گرداند.
 * `/login?reason=mobile-changed` از dialog تغییر موبایل (§۷.۶) بعد از `signOut` سمت کلاینت می‌آید —
 * خروج آن‌جا انجام شده، این‌جا فقط پیام نشان داده می‌شود.
 */
function ForcedLogoutNotice() {
  const searchParams = useSearchParams()
  const { t } = useTranslation()
  const reason = searchParams.get('reason')
  const date = searchParams.get('date')

  useEffect(() => {
    if (reason === 'absent') signOut({ redirect: false })
  }, [reason])

  if (reason === 'absent') {
    return (
      <Alert variant="destructive" className="mb-4" data-testid="login-absent-notice">
        <AlertIcon><KeenIcon icon="information-2" className="text-base" /></AlertIcon>
        <AlertContent>
          <AlertTitle>{t('auth.login.absent.title')}</AlertTitle>
          <AlertDescription>
            {date ? t('auth.login.absent.withDate', { date }) : t('auth.login.absent.withoutDate')}
          </AlertDescription>
        </AlertContent>
      </Alert>
    )
  }

  if (reason === 'mobile-changed') {
    return (
      <Alert variant="info" className="mb-4" data-testid="login-mobile-changed-notice">
        <AlertIcon><KeenIcon icon="information-2" className="text-base" /></AlertIcon>
        <AlertContent>
          <AlertTitle>{t('auth.login.mobileChanged.title')}</AlertTitle>
          <AlertDescription>{t('auth.login.mobileChanged.description')}</AlertDescription>
        </AlertContent>
      </Alert>
    )
  }

  return null
}
