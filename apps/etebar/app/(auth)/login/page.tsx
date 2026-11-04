'use client'

// الگو: ورود مبتنی بر شماره موبایل، رمز عبور اول (تصمیم سعید ۱۴۰۵/۰۸/۰۹، PACK.md تصمیم ۶).
// اگر کاربر رمز عبور دارد، مستقیم به مرحلهٔ رمز می‌رویم — هیچ پیامکی فرستاده نمی‌شود.
// رمز ندارد یا فراموش کرده ⇒ مسیر «فراموشی رمز» (OTP آنجاست). ورود مستقیم با OTP حذف شده است.
import { Suspense, useEffect, useState } from 'react'
import { signIn, signOut } from 'next-auth/react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { toast } from 'sonner'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Alert, AlertIcon, AlertDescription } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { AlertContent, AlertTitle } from '@atlas/ui'
import { useTranslation } from '@/hooks/useTranslation'

type Step = 'phone' | 'choose-type' | 'password'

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
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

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

      if (!data.hasPassword) {
        toast.info('برای این حساب رمز عبوری ثبت نشده؛ با کد پیامکی رمز تعیین کنید')
        router.push(`/reset-password?phone=${phone}`)
        return
      }

      setStep('password')
    } catch (err: any) {
      setError(err.message ?? 'خطای سرور — لطفاً دوباره تلاش کنید')
    } finally {
      setLoading(false)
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
    setPassword('')
    setShowSupplierNote(false)
  }

  return (
    <div className="block w-full space-y-5">
      <div className="space-y-1.5 pb-3">
        <h1 className="text-2xl font-semibold tracking-tight text-center">ورود به سامانه</h1>
        <p className="text-muted-foreground text-sm text-center">
          {step === 'phone' && 'شماره موبایل خود را وارد کنید'}
          {step === 'choose-type' && 'این شماره در سامانه یافت نشد'}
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Link
              href={`/register/personnel/step-1?mobile=${phone}&callbackUrl=${encodeURIComponent(callbackUrl)}`}
              className="flex flex-col gap-1 rounded-lg border border-input p-3.5 transition-colors hover:border-primary/50 hover:bg-primary/5"
            >
              <div className="flex items-center justify-center size-9 rounded-full bg-muted">
                <KeenIcon icon="people" className="text-base text-primary" />
              </div>
              <span className="text-sm font-medium mt-1">پرسنل سازمان هستم</span>
              <span className="text-xs text-muted-foreground">ثبت‌نام با کد ملی و تاریخ تولد</span>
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
