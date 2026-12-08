'use client'

import { FormEvent, useEffect, useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Alert, AlertDescription, AlertIcon, Button, Card, CardContent, CardHeader, CardTitle, InputOTP, InputOTPGroup, InputOTPSlot, KeenIcon } from '@atlas/ui'

const RESEND_SECONDS = 120

function westernDigits(value: string) {
  return value.replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
}

export default function VerifyLoginOtpPage() {
  const router = useRouter()
  const [mobile, setMobile] = useState(() => {
    if (typeof window === 'undefined') return ''
    const fromUrl = new URLSearchParams(window.location.search).get('mobile')
    if (fromUrl) return fromUrl
    return sessionStorage.getItem('bonyad-signup-mobile') || ''
  })
  const [code, setCode] = useState('')
  const [countdown, setCountdown] = useState(RESEND_SECONDS)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (mobile) {
      sessionStorage.setItem('bonyad-signup-mobile', mobile)
      return
    }
    const storedMobile = typeof window !== 'undefined' ? sessionStorage.getItem('bonyad-signup-mobile') : null
    if (!storedMobile) {
      router.replace('/login')
      return
    }
    setMobile(storedMobile)
  }, [mobile, router])

  useEffect(() => {
    if (countdown <= 0) return
    const timer = window.setTimeout(() => setCountdown((value) => value - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [countdown])

  async function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (code.length !== 6 || !mobile) return
    setError('')
    setLoading(true)
    const normalizedCode = westernDigits(code)
    try {
      const response = await fetch('/api/auth/register/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile, code: normalizedCode }),
      })
      const body = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(body.error || 'کد تأیید درست نیست.')
        setCode('')
        return
      }

      if (body.existing) {
        const result = await signIn('otp', { phone: mobile, code: normalizedCode, redirect: false })
        if (result?.error) {
          setError(result.error.includes('403') ? 'حساب کاربری شما غیرفعال است.' : 'ورود انجام نشد؛ دوباره کد بگیرید.')
          setCode('')
          return
        }
        sessionStorage.removeItem('bonyad-signup-mobile')
        router.replace('/dashboard')
        router.refresh()
        return
      }

      router.replace('/signup/details')
    } catch {
      setError('ارتباط با سامانه برقرار نشد؛ دوباره تلاش کنید.')
    } finally {
      setLoading(false)
    }
  }

  async function resendCode() {
    if (!mobile || countdown > 0) return
    setError('')
    setLoading(true)
    try {
      const response = await fetch('/api/auth/register/otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile }),
      })
      const body = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(body.error || 'ارسال دوبارهٔ کد انجام نشد.')
        return
      }
      setCode('')
      setCountdown(RESEND_SECONDS)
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
        <CardTitle className="text-xl">کد ورود یکبارمصرف</CardTitle>
        <p className="text-sm text-muted-foreground">
          کد شش‌رقمی ارسال‌شده با بله به <span dir="ltr" className="font-semibold">{mobile || '...'}</span> را وارد کنید.
        </p>
      </CardHeader>
      <CardContent>
        {error && <Alert variant="destructive" className="mb-4"><AlertIcon><KeenIcon icon="information-2" className="text-base" /></AlertIcon><AlertDescription>{error}</AlertDescription></Alert>}
        <form onSubmit={verifyCode} className="space-y-5">
          <div dir="ltr" className="flex flex-col items-center gap-4">
            <InputOTP maxLength={6} value={code} onChange={(value) => setCode(value.replace(/[^0-9۰-۹٠-٩]/g, '').slice(0, 6))} autoComplete="one-time-code" autoFocus>
              <InputOTPGroup>
                {[0, 1, 2, 3, 4, 5].map((index) => <InputOTPSlot key={index} index={index} />)}
              </InputOTPGroup>
            </InputOTP>
            <p className="text-sm text-muted-foreground">
              {countdown > 0 ? <>ارسال دوبارهٔ کد تا <span dir="ltr" className="font-semibold">{countdownLabel}</span></> : (
                <button type="button" onClick={resendCode} disabled={loading} className="font-semibold text-primary hover:underline disabled:opacity-50">ارسال دوبارهٔ کد</button>
              )}
            </p>
          </div>
          <Button type="submit" variant="primary" className="w-full" disabled={loading || code.length !== 6}>
            {loading ? 'در حال بررسی...' : 'تأیید و ادامه'}
          </Button>
          <button type="button" className="w-full text-sm text-muted-foreground underline" onClick={() => router.replace('/login')}>ویرایش شمارهٔ موبایل</button>
        </form>
      </CardContent>
    </Card>
  )
}
