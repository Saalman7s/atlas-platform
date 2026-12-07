'use client'

import Link from 'next/link'
import { FormEvent, useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Alert, AlertDescription, AlertIcon, Button, Card, CardContent, CardHeader, CardTitle, Input, KeenIcon, Label } from '@atlas/ui'

export default function SignupPage() {
  const router = useRouter()
  const [step, setStep] = useState<'phone' | 'details'>('phone')
  const [mobile, setMobile] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function sendOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(''); setMessage(''); setLoading(true)
    const response = await fetch('/api/auth/register/otp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mobile }) })
    const body = await response.json().catch(() => ({}))
    setLoading(false)
    if (!response.ok) return setError(body.error || 'ارسال کد انجام نشد.')
    setStep('details')
    setMessage('کد تأیید برای شمارهٔ شما ارسال شد. کد پنج دقیقه اعتبار دارد.')
  }

  async function createAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(''); setLoading(true)
    const data = new FormData(event.currentTarget)
    const response = await fetch('/api/auth/register', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobile, code: data.get('code'), name: data.get('name'), password: data.get('password'), passwordConfirmation: data.get('passwordConfirmation') }),
    })
    const body = await response.json().catch(() => ({}))
    if (!response.ok) { setLoading(false); return setError(body.error || 'ساخت حساب انجام نشد.') }
    const result = await signIn('password', { identifier: mobile, password: data.get('password'), redirect: false })
    setLoading(false)
    if (result?.error) return setError('حساب ساخته شد، اما ورود خودکار انجام نشد. از صفحهٔ ورود استفاده کنید.')
    router.replace('/dashboard')
    router.refresh()
  }

  return (
    <Card className="w-full border-0 shadow-none">
      <CardHeader className="pb-2 text-center">
        <CardTitle className="text-xl">ساخت حساب کاربری</CardTitle>
        <p className="text-sm text-muted-foreground">ابتدا شمارهٔ همراه را تأیید کنید؛ درخواست عضویت و امکانات ویژه درون سامانه تکمیل می‌شود.</p>
      </CardHeader>
      <CardContent>
        {error && <Alert variant="destructive" className="mb-4"><AlertIcon><KeenIcon icon="information-2" className="text-base" /></AlertIcon><AlertDescription>{error}</AlertDescription></Alert>}
        {message && <Alert className="mb-4"><AlertDescription>{message}</AlertDescription></Alert>}
        {step === 'phone' ? <form onSubmit={sendOtp} className="space-y-4">
          <div className="space-y-1.5"><Label htmlFor="mobile" variant="primary">شمارهٔ همراه</Label><Input id="mobile" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" className="text-left" placeholder="09123456789" value={mobile} onChange={(event) => setMobile(event.target.value)} required /></div>
          <Button type="submit" variant="primary" className="w-full" disabled={loading}>{loading ? 'در حال ارسال...' : 'دریافت کد تأیید'}</Button>
        </form> : <form onSubmit={createAccount} className="space-y-4">
          <div className="space-y-1.5"><Label htmlFor="code" variant="primary">کد شش‌رقمی</Label><Input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" dir="ltr" className="text-left tracking-[0.3em]" minLength={6} maxLength={6} required /></div>
          <div className="space-y-1.5"><Label htmlFor="name" variant="primary">نام و نام خانوادگی</Label><Input id="name" name="name" autoComplete="name" minLength={2} maxLength={100} required /></div>
          <div className="space-y-1.5"><Label htmlFor="password" variant="primary">رمز عبور</Label><Input id="password" name="password" type="password" autoComplete="new-password" dir="ltr" className="text-left" minLength={10} required /><p className="text-xs text-muted-foreground">حداقل ۱۰ نویسه</p></div>
          <div className="space-y-1.5"><Label htmlFor="passwordConfirmation" variant="primary">تکرار رمز عبور</Label><Input id="passwordConfirmation" name="passwordConfirmation" type="password" autoComplete="new-password" dir="ltr" className="text-left" minLength={10} required /></div>
          <Button type="submit" variant="primary" className="w-full" disabled={loading}>{loading ? 'در حال ساخت حساب...' : 'تأیید و ساخت حساب'}</Button>
          <button type="button" className="w-full text-sm text-muted-foreground underline" onClick={() => { setStep('phone'); setMessage(''); setError('') }}>ویرایش شماره</button>
        </form>}
        <p className="mt-5 text-center text-sm text-muted-foreground">حساب دارید؟ <Link className="font-medium text-primary" href="/login">وارد شوید</Link></p>
      </CardContent>
    </Card>
  )
}
