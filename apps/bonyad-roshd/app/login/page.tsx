'use client'

import { FormEvent, useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Alert, AlertDescription, AlertIcon, Button, Card, CardContent, CardHeader, CardTitle, Input, KeenIcon, Label } from '@atlas/ui'

type LoginMethod = 'otp' | 'password'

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
  const [method, setMethod] = useState<LoginMethod>('otp')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setLoading(true)

    const form = new FormData(event.currentTarget)
    const mobile = normalizeMobile(String(form.get('mobile') ?? ''))
    if (!mobile) {
      setError('شمارهٔ موبایل معتبر وارد کنید.')
      setLoading(false)
      return
    }

    if (method === 'password') {
      const password = String(form.get('password') ?? '')
      if (!password) {
        setError('رمز عبور را وارد کنید.')
        setLoading(false)
        return
      }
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
          return
        }
        router.replace('/dashboard')
        router.refresh()
      } catch {
        setError('ارتباط با سامانه برقرار نشد؛ دوباره تلاش کنید.')
      } finally {
        setLoading(false)
      }
      return
    }

    try {
      const response = await fetch('/api/auth/register/otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile }),
      })
      const body = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(body.error || 'ارسال کد ورود انجام نشد.')
        return
      }
      sessionStorage.setItem('bonyad-signup-mobile', mobile)
      router.push('/login/verify-otp')
    } catch {
      setError('ارتباط با سامانه برقرار نشد؛ دوباره تلاش کنید.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="w-full border-0 shadow-none">
      <CardHeader className="text-center pb-2">
        <CardTitle className="text-xl">ورود یا ثبت‌نام</CardTitle>
        <p className="text-muted-foreground text-sm">ورود با کد بله یا رمز عبور حساب خود را انتخاب کنید.</p>
      </CardHeader>
      <CardContent>
        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertIcon><KeenIcon icon="information-2" className="text-base" /></AlertIcon>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <div className="mb-4 grid grid-cols-2 gap-2 rounded-lg bg-muted p-1">
          <button type="button" aria-pressed={method === 'otp'} onClick={() => { setMethod('otp'); setError('') }} className={`rounded-md px-3 py-2 text-sm font-medium transition ${method === 'otp' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground'}`}>
            کد یکبارمصرف بله
          </button>
          <button type="button" aria-pressed={method === 'password'} onClick={() => { setMethod('password'); setError('') }} className={`rounded-md px-3 py-2 text-sm font-medium transition ${method === 'password' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground'}`}>
            رمز عبور
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="mobile" variant="primary">شمارهٔ موبایل</Label>
            <Input id="mobile" name="mobile" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" required placeholder="09123456789" className="text-left" />
          </div>
          {method === 'password' && (
            <div className="space-y-1.5">
              <Label htmlFor="password" variant="primary">رمز عبور</Label>
              <Input id="password" name="password" type="password" autoComplete="current-password" dir="ltr" required className="text-left" />
            </div>
          )}
          <Button type="submit" variant="primary" className="w-full" disabled={loading}>
            {loading ? (method === 'otp' ? 'در حال ارسال کد...' : 'در حال ورود...') : (method === 'otp' ? 'دریافت کد ورود' : 'ورود با رمز عبور')}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
