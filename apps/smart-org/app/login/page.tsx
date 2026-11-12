// Source: apps/etebar/app/dashboard/my-shares/complete-profile/_components/mobile-change-dialog.tsx
// برای الگوی دو مرحله‌ای + InputOTP — نه apps/mizban/app/login/page.tsx (آن
// تک‌مرحله‌ای رمز عبور بود). کارت ۷ب: ورود حالا رمز عبور ⇒ کد پیامکی ⇒ سشن.
// کارت ۸ب: نشان دادن کانال کد (via) و کادر اختیاری اتصال پیام‌رسان.
'use client'

import { useState, FormEvent, useRef } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Alert, AlertIcon, AlertDescription } from '@atlas/ui'
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'

// پیام‌های ?reason= — کارت ۷ب یکی اضافه کرد ('idle')؛ 'mobile-changed' از
// apps/etebar آمده، همان الگوی query-param.
const REASON_MESSAGES: Record<string, string> = {
  idle: 'به دلیل عدم فعالیت از سامانه خارج شدید — دوباره وارد شوید',
  'mobile-changed': 'شماره موبایل تغییر کرد — با شماره‌ی تازه وارد شوید',
}

// پیام کانال — کارت ۸ب
const VIA_MESSAGES: Record<string, string> = {
  SAFIR: 'کد در بله فرستاده شد',
  BALE_BOT: 'کد را دستیار سازمان در بله فرستاد',
  RUBIKA_BOT: 'کد را دستیار سازمان در روبیکا فرستاد',
  SMS: 'کد با پیامک فرستاده شد',
}

export default function LoginPage() {
  const router = useRouter()
  const [step, setStep] = useState<'password' | 'otp'>('password')
  const [mobile, setMobile] = useState('')
  const [challenge, setChallenge] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  // کانال ارسال کد — کارت ۸ب
  const [via, setVia] = useState<string | null>(null)
  // مقدار اولیهٔ lazy (نه useEffect+setState) — روی سرور window نیست (''),
  // روی کلاینت همان رندر اول پیام را دارد، بی cascade رندر اضافه.
  const [notice, setNotice] = useState(() => {
    if (typeof window === 'undefined') return ''
    const reason = new URLSearchParams(window.location.search).get('reason')
    return (reason && REASON_MESSAGES[reason]) || ''
  })
  const [loading, setLoading] = useState(false)
  const lastSubmittedCode = useRef<string>('')
  // رمز عبور نگه‌داشته می‌شود فقط برای «ارسال دوباره» — به state نمی‌رود
  const passwordRef = useRef<string>('')

  // helper مشترک برای فراخوانی login/start
  async function callLoginStart(mobileValue: string, password: string) {
    const res = await fetch('/api/auth/login/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobile: mobileValue, password }),
    })
    const data = await res.json()
    // ok:false یعنی کد ارسال نشد (۴۲۹ یا خطای داخلی)
    if (!data.ok) throw new Error(data.error || 'ارسال کد ناموفق بود')
    if (!res.ok || !data.success) throw new Error(data.error || 'ورود ناموفق بود')
    return data as {
      success: boolean
      challenge: string
      ok: boolean
      via: string | null
    }
  }

  async function submitOtp(otpCode: string) {
    // Double-submit guard: if loading or same code was already sent
    if (loading || otpCode.length !== 6 || otpCode === lastSubmittedCode.current) {
      return
    }

    setError('')
    lastSubmittedCode.current = otpCode
    setLoading(true)

    const result = await signIn('otp', { challenge, code: otpCode, redirect: false })
    setLoading(false)

    if (result?.error) {
      // Wrong code: clear fields and refocus for new auto-submit
      setError(result.error)
      setCode('')
      lastSubmittedCode.current = ''
      return
    }

    router.push('/dashboard')
    router.refresh()
  }

  async function handlePasswordSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setLoading(true)

    const fd = new FormData(e.currentTarget)
    const mobileValue = (fd.get('mobile') as string) || ''
    const password = (fd.get('password') as string) || ''

    if (!mobileValue || !password) {
      setError('موبایل و رمز عبور الزامی است')
      setLoading(false)
      return
    }

    try {
      const data = await callLoginStart(mobileValue, password)
      // رمز فقط در ref نگه داشته می‌شود — برای «ارسال دوباره»
      passwordRef.current = password
      setMobile(mobileValue)
      setChallenge(data.challenge)
      setVia(data.via ?? null)
      setCode('')
      setNotice('')
      lastSubmittedCode.current = ''
      setStep('otp')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ورود ناموفق بود')
    } finally {
      setLoading(false)
    }
  }

  // «ارسال دوباره» — کد دوباره ارسال می‌شود و متن کانال به‌روز می‌شود
  async function handleResend() {
    if (loading) return
    setError('')
    setLoading(true)
    try {
      const data = await callLoginStart(mobile, passwordRef.current)
      setChallenge(data.challenge)
      setVia(data.via ?? null)
      setCode('')
      lastSubmittedCode.current = ''
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ارسال دوباره ناموفق بود')
    } finally {
      setLoading(false)
    }
  }

  async function handleOtpSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    await submitOtp(code)
  }

  function backToPassword() {
    setStep('password')
    setChallenge('')
    setCode('')
    setError('')
    setVia(null)
    lastSubmittedCode.current = ''
    passwordRef.current = ''
  }

  return (
    <Card className="w-full border-0 shadow-none">
      <CardHeader className="text-center pb-2">
        <CardTitle className="text-xl">
          {step === 'password' ? 'ورود به سامانه' : 'تایید کد'}
        </CardTitle>
        <p className="text-muted-foreground text-sm">
          {step === 'password'
            ? 'موبایل و رمز عبور خود را وارد کنید'
            : via
              ? (VIA_MESSAGES[via] ?? `کد ۶ رقمی ارسال‌شده به ${mobile} را وارد کنید`)
              : `کد ۶ رقمی ارسال‌شده به ${mobile} را وارد کنید`}
        </p>
      </CardHeader>
      <CardContent>
        {notice && (
          <Alert variant="info" className="mb-4">
            <AlertIcon>
              <KeenIcon icon="information-2" className="text-base" />
            </AlertIcon>
            <AlertDescription>{notice}</AlertDescription>
          </Alert>
        )}
        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertIcon>
              <KeenIcon icon="information-2" className="text-base" />
            </AlertIcon>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {step === 'password' ? (
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="mobile" variant="primary">موبایل</Label>
              <Input
                id="mobile"
                name="mobile"
                type="text"
                inputMode="numeric"
                dir="ltr"
                placeholder="09120000000"
                className="text-left"
                required
                autoFocus
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password" variant="primary">رمز عبور</Label>
              <Input
                id="password"
                name="password"
                type="password"
                dir="ltr"
                placeholder="••••••••"
                className="text-left"
                required
              />
            </div>

            <Button type="submit" variant="primary" className="w-full" disabled={loading}>
              {loading ? 'در حال بررسی...' : 'ادامه'}
            </Button>
          </form>
        ) : (
          <>
            <form onSubmit={handleOtpSubmit} className="space-y-4">
              <div dir="ltr" className="flex flex-col items-center gap-3">
                <InputOTP
                  maxLength={6}
                  value={code}
                  onChange={(v) => {
                    const newCode = v.replace(/\D/g, '')
                    setCode(newCode)
                    // Auto-submit when sixth digit is entered — کارت ۳ دست نخورد
                    if (newCode.length === 6) {
                      submitOtp(newCode)
                    }
                  }}
                  autoFocus
                  autoComplete="one-time-code"
                  inputMode="numeric"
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
              </div>

              <Button type="submit" variant="primary" className="w-full" disabled={loading || code.length !== 6}>
                {loading ? 'در حال ورود...' : 'ورود به سامانه'}
              </Button>
              <Button type="button" variant="outline" className="w-full" onClick={handleResend} disabled={loading}>
                ارسال دوباره
              </Button>
              <Button type="button" variant="outline" className="w-full" onClick={backToPassword} disabled={loading}>
                بازگشت
              </Button>
            </form>
          </>
        )}
      </CardContent>
    </Card>
  )
}
