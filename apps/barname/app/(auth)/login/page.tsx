// Source: apps/etebar/app/(auth)/login/page.tsx
//
// فقط موبایل + رمز عبور، در یک مرحله. مرحله‌ی `/api/auth/identify`، شاخه‌ی پرسنل،
// ثبت‌نام، فراموشی رمز و بنر `?reason=absent` ی etebar این‌جا نیست: این اپ
// **خودثبت‌نامی ندارد** و حساب‌های دمو از fixture های کارت ۳ می‌آیند (ت۳).
'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { toLatinDigits } from '@atlas/persian-text'
import { Alert, AlertDescription, AlertIcon, Button, Input, KeenIcon, Label } from '@atlas/ui'
import { validateLoginInput } from './actions'

/** Only allow relative same-origin paths — no absolute URLs, no protocol-relative //evil.com */
function isSafeRedirect(url: string): boolean {
  return url.startsWith('/') && !url.startsWith('//') && !/[\\\u0000-\u001f]|%5c/i.test(url)
}

export default function LoginPage() {
  const router = useRouter()
  // Lazy initialiser: read callbackUrl once at mount from window.location — avoids setState-in-effect.
  const [callbackUrl] = useState(() => {
    if (typeof window === 'undefined') return '/dashboard'
    const raw = new URLSearchParams(window.location.search).get('callbackUrl') ?? ''
    return isSafeRedirect(raw) ? raw : '/dashboard'
  })
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    const invalid = validateLoginInput({ phone, password })
    if (invalid) {
      setError(invalid)
      return
    }

    setLoading(true)
    try {
      const result = await signIn('password', { identifier: phone, password, redirect: false })
      if (result?.error) {
        // provider های @atlas/auth خطا را به‌صورت JSON (`{code, message}`) پرتاب می‌کنند؛
        // پیام قفل‌بودن حساب (۴۲۳) هم از همین راه می‌آید (lib/auth.ts → canSignIn).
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

  return (
    <div className="block w-full space-y-5">
      <div className="space-y-1.5 pb-3">
        <h1 className="text-2xl font-semibold tracking-tight text-center">ورود به سامانه</h1>
        <p className="text-muted-foreground text-sm text-center">
          شماره موبایل و رمز عبور خود را وارد کنید
        </p>
      </div>

      {error && (
        <Alert variant="destructive" className="mb-4" data-testid="login-error">
          <AlertIcon>
            <KeenIcon icon="information-2" className="text-base" />
          </AlertIcon>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="phone" variant="primary">شماره موبایل</Label>
          <Input
            id="phone"
            value={phone}
            // ارقام فارسی/عربی هم پذیرفته می‌شود — روی تبلت نماینده‌ی شهر (کارت ۹) صفحه‌کلید
            // فارسی رقم فارسی می‌دهد و regex ی `^09\d{9}$` آن را رد می‌کرد.
            onChange={(e) => setPhone(toLatinDigits(e.target.value).replace(/\D/g, '').slice(0, 11))}
            maxLength={11}
            inputMode="numeric"
            dir="ltr"
            placeholder="09xxxxxxxxx"
            className="text-left"
            autoFocus
            autoComplete="username"
            required
          />
        </div>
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
            autoComplete="current-password"
            required
          />
        </div>
        <Button type="submit" variant="primary" className="w-full" disabled={loading}>
          {loading ? 'در حال ورود...' : 'ورود به سامانه'}
        </Button>
      </form>

      {/* بی «ثبت‌نام»، بی «فراموشی رمز»: حساب‌ها را مدیر سامانه می‌سازد
          (/dashboard/admin/users، ت۹) و رمز را او تعیین می‌کند. */}
    </div>
  )
}
