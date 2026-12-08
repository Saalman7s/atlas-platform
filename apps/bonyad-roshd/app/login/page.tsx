'use client'

import { FormEvent, useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Alert, AlertDescription, AlertIcon, Button, Card, CardContent, CardHeader, CardTitle, Input, KeenIcon, Label } from '@atlas/ui'

type LoginStep = 'phone' | 'password'

function normalizeMobile(value: string) {
  const digits = value.trim()
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/[\s()-]/g, '')
    .replace(/^\+98/, '0')
    .replace(/^0098/, '0')
  return /^09\d{9}$/.test(digits) ? digits : null
}

export default function LoginPage() {
  const router = useRouter()
  const [step, setStep] = useState<LoginStep>('phone')
  const [mobileInput, setMobileInput] = useState('')
  const [mobile, setMobile] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function getMobile() {
    const normalized = normalizeMobile(mobileInput)
    if (!normalized) {
      setError('شمارهٔ موبایل معتبر وارد کنید؛ شماره باید با ۰۹ شروع شود و ۱۱ رقم باشد.')
      return null
    }
    setMobile(normalized)
    setError('')
    return normalized
  }

  async function handlePhoneSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setLoading(true)
    const normalized = getMobile()
    if (!normalized) {
      setLoading(false)
      return
    }

    try {
      const identifyResponse = await fetch('/api/auth/identify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile: normalized }),
      })
      const identifyBody = await identifyResponse.json().catch(() => ({}))
      if (!identifyResponse.ok) {
        setError(identifyBody.error || 'بررسی شمارهٔ موبایل انجام نشد.')
        return
      }

      if (identifyBody.exists && identifyBody.hasPassword) {
        setStep('password')
        return
      }
      if (identifyBody.exists) {
        await sendLoginOtp(normalized)
        return
      }

      await sendLoginOtp(normalized)
    } catch {
      setError('ارتباط با سامانه برقرار نشد؛ دوباره تلاش کنید.')
    } finally {
      setLoading(false)
    }
  }

  async function sendLoginOtp(normalized: string) {
    setError('')
    setLoading(true)
    try {
      const response = await fetch('/api/auth/register/otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile: normalized }),
      })
      const body = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(body.error || 'ارسال کد ورود انجام نشد.')
        return
      }
      sessionStorage.setItem('bonyad-signup-mobile', normalized)
      router.push('/login/verify-otp')
    } catch {
      setError('ارتباط با سامانه برقرار نشد؛ دوباره تلاش کنید.')
    } finally {
      setLoading(false)
    }
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const result = await signIn('password', { identifier: mobile, password, redirect: false })
      if (result?.error) {
        let message = 'شمارهٔ موبایل یا رمز عبور درست نیست.'
        try {
          const parsed = JSON.parse(result.error) as { message?: string }
          if (parsed.message === 'حساب کاربری غیرفعال است') message = parsed.message
        } catch {
          // Keep the generic credential error for unstructured responses.
        }
        setError(message)
        setPassword('')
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

  function backToPhone() {
    setStep('phone')
    setPassword('')
    setError('')
  }

  return (
    <Card className="w-full border-0 shadow-none">
      <CardHeader className="text-center pb-2">
        <CardTitle className="text-xl">{step === 'phone' ? 'ورود / ثبت‌نام در رشدانه' : 'ورود با رمز عبور'}</CardTitle>
        <p className="text-muted-foreground text-sm">
          {step === 'phone' ? 'شمارهٔ موبایل را وارد کنید؛ اگر حساب داشته باشید رمز می‌گیریم، وگرنه کد ثبت‌نام می‌فرستیم.' : <>حساب <span dir="ltr" className="font-medium">{mobile}</span></>}
        </p>
      </CardHeader>
      <CardContent>
        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertIcon><KeenIcon icon="information-2" className="text-base" /></AlertIcon>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {step === 'phone' ? (
          <form onSubmit={handlePhoneSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="mobile" variant="primary">شمارهٔ موبایل</Label>
              <Input id="mobile" value={mobileInput} onChange={(event) => setMobileInput(event.target.value)} type="tel" inputMode="tel" autoComplete="tel" dir="ltr" required placeholder="09123456789" className="text-left" autoFocus />
            </div>
            <Button type="submit" variant="primary" className="w-full" disabled={loading}>{loading ? 'در حال بررسی...' : 'ادامه'}</Button>
          </form>
        ) : (
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="password" variant="primary">رمز عبور</Label>
              <Input id="password" value={password} onChange={(event) => setPassword(event.target.value)} type="password" autoComplete="current-password" dir="ltr" required placeholder="••••••••" className="text-left" autoFocus />
            </div>
            <Button type="submit" variant="primary" className="w-full" disabled={loading}>{loading ? 'در حال ورود...' : 'ورود به سامانه'}</Button>
            <div className="text-center">
              <Link href={`/login/forgot-password?mobile=${encodeURIComponent(mobile)}`} className="text-sm text-primary hover:underline">فراموشی رمز عبور</Link>
            </div>
            <Button type="button" variant="outline" className="w-full" disabled={loading} onClick={() => void sendLoginOtp(mobile)}>ورود با کد یکبارمصرف بله</Button>
            <Button type="button" variant="ghost" className="w-full" disabled={loading} onClick={backToPhone}>بازگشت و انتخاب روش دیگر</Button>
          </form>
        )}
      </CardContent>
    </Card>
  )
}
