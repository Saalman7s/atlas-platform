'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { signIn } from 'next-auth/react'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Alert, AlertIcon, AlertContent, AlertTitle, AlertDescription } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'

const STORAGE_KEY = 'etebar-personnel-signup'

interface SignupState {
  personnelId: string
  mobile: string
  otpCode: string
  birthDate: string
  callbackUrl?: string
}

export default function RetiredSignupStep3() {
  const router = useRouter()
  const [state, setState] = useState<SignupState | null>(null)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) {
      router.replace('/register/personnel/retired/step-1')
      return
    }
    const parsed = JSON.parse(raw)
    if (!parsed.otpCode) {
      router.replace('/register/personnel/retired/step-2')
      return
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from sessionStorage
    setState(parsed)
  }, [router])

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (password && password.length < 6) { setError('رمز عبور باید حداقل ۶ کاراکتر باشد'); return }
    if (password !== confirmPassword) { setError('رمز عبور و تکرار آن یکسان نیستند'); return }
    if (!state) return

    setLoading(true)
    try {
      const res = await fetch('/api/auth/personnel/retired/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          personnelId: state.personnelId,
          mobile: state.mobile,
          otpCode: state.otpCode,
          password: password || undefined,
          birthDate: state.birthDate,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setError(data.error ?? 'خطا در ثبت‌نام')
        setLoading(false)
        return
      }

      sessionStorage.removeItem(STORAGE_KEY)

      if (!password) {
        // رمز عبور تعیین نشده — امکان ورود با «signIn» فوری وجود نداره
        // (رمز تصادفی سمت سرور ساخته شده)، پس کاربر از /login با همون
        // شماره موبایل و کد پیامکی وارد می‌شه.
        router.push('/register/personnel/success')
        return
      }

      const signInResult = await signIn('password', { identifier: state.mobile, password, redirect: false })
      setLoading(false)

      if (signInResult?.error) {
        router.push('/register/personnel/success')
        return
      }
      router.push(state.callbackUrl ?? '/dashboard')
      router.refresh()
    } catch {
      setError('خطای سرور — لطفاً دوباره تلاش کنید')
      setLoading(false)
    }
  }

  if (!state) return null

  return (
    <div className="block w-full space-y-5">
      <div className="space-y-1.5 pb-3">
        <h1 className="text-2xl font-semibold tracking-tight text-center">تعیین رمز عبور</h1>
        <p className="text-muted-foreground text-sm text-center">
          تعیین رمز عبور اختیاری است. در صورت عدم تعیین، ورود به سامانه صرفاً از طریق کد پیامکی امکان‌پذیر خواهد بود.
        </p>
      </div>

      <Alert variant="info" className="mb-4">
        <AlertIcon><KeenIcon icon="information-2" className="text-base" /></AlertIcon>
        <AlertContent>
          <AlertTitle>پیشنهاد می‌شود رمز عبور تعیین کنید</AlertTitle>
          <AlertDescription>
            در مواقعی که سامانه‌های پیامکی با اختلال مواجه می‌شوند، ورود با کد پیامکی امکان‌پذیر نخواهد بود.
            تعیین رمز عبور تضمین می‌کند در چنین شرایطی نیز بدون مشکل به حساب کاربری خود دسترسی داشته باشید.
          </AlertDescription>
        </AlertContent>
      </Alert>

      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertIcon><KeenIcon icon="information-2" className="text-base" /></AlertIcon>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="password" variant="primary">رمز عبور</Label>
          <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} dir="ltr" className="text-left" placeholder="••••••••" />
          <p className="text-xs text-muted-foreground">اگه خالی بذارید، فقط با کد پیامکی وارد می‌شید — حداقل ۶ کاراکتر اگه پر کنید</p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="confirmPassword" variant="primary">تکرار رمز عبور</Label>
          <Input id="confirmPassword" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} dir="ltr" className="text-left" placeholder="••••••••" />
        </div>
        <Button type="submit" variant="primary" className="w-full" disabled={loading}>
          {loading ? 'در حال ثبت‌نام...' : 'تکمیل ثبت‌نام'}
        </Button>
      </form>
    </div>
  )
}
