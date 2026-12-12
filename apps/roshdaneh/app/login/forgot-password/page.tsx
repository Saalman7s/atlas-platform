'use client'

import { FormEvent, useEffect, useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Alert, AlertDescription, AlertIcon, Button, Card, CardContent, CardHeader, CardTitle, Input, InputOTP, InputOTPGroup, InputOTPSlot, KeenIcon, Label } from '@atlas/ui'

type Step = 'phone' | 'confirm' | 'otp' | 'password'
const RESEND_SECONDS = 120

function westernDigits(value: string) {
  return value.replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
}

function normalizeMobile(value: string) {
  const digits = westernDigits(value).trim().replace(/[\s()-]/g, '').replace(/^\+98/, '0').replace(/^0098/, '0')
  return /^09\d{9}$/.test(digits) ? digits : null
}

export default function ForgotPasswordPage() {
  const router = useRouter()
  const [step, setStep] = useState<Step>(() => typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('mobile') ? 'confirm' : 'phone')
  const [mobile, setMobile] = useState(() => typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('mobile') || '' : '')
  const [code, setCode] = useState('')
  const [resetToken, setResetToken] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [countdown, setCountdown] = useState(RESEND_SECONDS)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (step !== 'otp' || countdown <= 0) return
    const timer = window.setTimeout(() => setCountdown((value) => value - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [step, countdown])

  async function sendCode(targetMobile: string) {
    const response = await fetch('/api/auth/password/forgot/send-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobile: targetMobile }),
    })
    const body = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(body.error || 'ارسال کد انجام نشد.')
  }

  async function submitPhone(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const normalized = normalizeMobile(mobile)
    if (!normalized) {
      setError('شمارهٔ موبایل معتبر وارد کنید.')
      return
    }
    setMobile(normalized)
    setStep('confirm')
    setError('')
  }

  async function requestCode() {
    const normalized = normalizeMobile(mobile)
    if (!normalized) {
      setError('شمارهٔ موبایل معتبر وارد کنید.')
      setStep('phone')
      return
    }
    setLoading(true)
    setError('')
    try {
      await sendCode(normalized)
      setMobile(normalized)
      setCode('')
      setCountdown(RESEND_SECONDS)
      setStep('otp')
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : 'ارتباط با سامانه برقرار نشد.')
    } finally {
      setLoading(false)
    }
  }

  async function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const normalizedCode = westernDigits(code)
    if (normalizedCode.length !== 6) return
    setLoading(true)
    setError('')
    try {
      const response = await fetch('/api/auth/password/forgot/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile, code: normalizedCode }),
      })
      const body = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(body.error || 'کد تأیید معتبر نیست.')
        setCode('')
        return
      }
      setResetToken(body.resetToken)
      setStep('password')
    } catch {
      setError('ارتباط با سامانه برقرار نشد؛ دوباره تلاش کنید.')
    } finally {
      setLoading(false)
    }
  }

  async function resendCode() {
    setLoading(true)
    setError('')
    try {
      await sendCode(mobile)
      setCode('')
      setCountdown(RESEND_SECONDS)
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : 'ارسال دوبارهٔ کد انجام نشد.')
    } finally {
      setLoading(false)
    }
  }

  async function submitPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (password.length < 8) {
      setError('رمز عبور باید حداقل ۸ کاراکتر باشد.')
      return
    }
    if (password !== passwordConfirmation) {
      setError('تکرار رمز عبور یکسان نیست.')
      return
    }

    setLoading(true)
    try {
      const response = await fetch('/api/auth/password/forgot/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile, resetToken, password, passwordConfirmation }),
      })
      const body = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(body.error || 'تغییر رمز انجام نشد.')
        return
      }

      const result = await signIn('password', { identifier: mobile, password, redirect: false })
      if (result?.error) {
        router.replace('/login?passwordReset=success')
        return
      }
      router.replace('/dashboard')
      router.refresh()
    } catch {
      setError('ارتباط با سامانه برقرار نشد؛ دوباره تلاش کنید.')
    } finally {
      setLoading(false)
    }
  }

  const countdownLabel = `${Math.floor(countdown / 60)}:${String(countdown % 60).padStart(2, '0')}`

  return (
    <Card className="w-full border-0 shadow-none">
      <CardHeader className="pb-2 text-center">
        <CardTitle className="text-xl">{step === 'password' ? 'تعیین رمز عبور تازه' : 'فراموشی رمز عبور'}</CardTitle>
        <p className="text-sm text-muted-foreground">
          {step === 'phone' && 'شمارهٔ موبایل حساب خود را وارد کنید.'}
          {step === 'confirm' && <>برای تغییر رمز حساب <span dir="ltr" className="font-medium">{mobile}</span> کد بله می‌فرستیم.</>}
          {step === 'otp' && <>کد شش‌رقمی ارسال‌شده با بله به <span dir="ltr" className="font-medium">{mobile}</span> را وارد کنید.</>}
          {step === 'password' && 'پس از تأیید کد، رمز تازه را انتخاب کنید؛ سپس وارد حساب می‌شوید.'}
        </p>
      </CardHeader>
      <CardContent>
        {error && <Alert variant="destructive" className="mb-4"><AlertIcon><KeenIcon icon="information-2" className="text-base" /></AlertIcon><AlertDescription>{error}</AlertDescription></Alert>}

        {step === 'phone' && (
          <form onSubmit={submitPhone} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="mobile" variant="primary">شمارهٔ موبایل</Label>
              <Input id="mobile" value={mobile} onChange={(event) => setMobile(event.target.value)} type="tel" inputMode="tel" autoComplete="tel" dir="ltr" required placeholder="09123456789" className="text-left" autoFocus />
            </div>
            <Button type="submit" variant="primary" className="w-full">ادامه</Button>
          </form>
        )}

        {step === 'confirm' && (
          <div className="space-y-3">
            <Button type="button" variant="primary" className="w-full" disabled={loading} onClick={requestCode}>{loading ? 'در حال ارسال...' : 'ارسال کد تغییر رمز با بله'}</Button>
            <Button type="button" variant="ghost" className="w-full" disabled={loading} onClick={() => setStep('phone')}>ویرایش شماره</Button>
          </div>
        )}

        {step === 'otp' && (
          <form onSubmit={verifyCode} className="space-y-5">
            <div dir="ltr" className="flex flex-col items-center gap-4">
              <InputOTP maxLength={6} value={code} onChange={(value) => setCode(value.replace(/[^0-9۰-۹٠-٩]/g, '').slice(0, 6))} autoComplete="one-time-code" autoFocus disabled={loading}>
                <InputOTPGroup>{[0, 1, 2, 3, 4, 5].map((index) => <InputOTPSlot key={index} index={index} />)}</InputOTPGroup>
              </InputOTP>
              <p className="text-sm text-muted-foreground">
                {countdown > 0 ? <>ارسال دوبارهٔ کد تا <span dir="ltr" className="font-semibold">{countdownLabel}</span></> : <button type="button" onClick={resendCode} disabled={loading} className="font-semibold text-primary hover:underline disabled:opacity-50">ارسال دوبارهٔ کد</button>}
              </p>
            </div>
            <Button type="submit" variant="primary" className="w-full" disabled={loading || code.length !== 6}>{loading ? 'در حال بررسی...' : 'تأیید کد'}</Button>
            <Button type="button" variant="ghost" className="w-full" disabled={loading} onClick={() => setStep('confirm')}>بازگشت</Button>
          </form>
        )}

        {step === 'password' && (
          <form onSubmit={submitPassword} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="new-password" variant="primary">رمز عبور تازه</Label>
              <Input id="new-password" value={password} onChange={(event) => setPassword(event.target.value)} type="password" autoComplete="new-password" dir="ltr" required minLength={8} placeholder="حداقل ۸ کاراکتر" className="text-left" autoFocus />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password-confirmation" variant="primary">تکرار رمز عبور</Label>
              <Input id="password-confirmation" value={passwordConfirmation} onChange={(event) => setPasswordConfirmation(event.target.value)} type="password" autoComplete="new-password" dir="ltr" required minLength={8} className="text-left" />
            </div>
            <Button type="submit" variant="primary" className="w-full" disabled={loading}>{loading ? 'در حال تغییر رمز و ورود...' : 'تغییر رمز و ورود'}</Button>
          </form>
        )}
      </CardContent>
    </Card>
  )
}
