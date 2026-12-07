'use client'

import Link from 'next/link'
import { FormEvent, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Alert, AlertDescription, AlertIcon, Button, Card, CardContent, CardHeader, CardTitle, Input, KeenIcon, Label } from '@atlas/ui'

export default function SignupPage() {
  const router = useRouter()
  const [mobile, setMobile] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function sendOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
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
        setError(body.error || 'ارسال کد انجام نشد.')
        return
      }
      sessionStorage.setItem('bonyad-signup-mobile', mobile)
      router.push('/signup/verify-otp')
    } catch {
      setError('ارتباط با سامانه برقرار نشد؛ دوباره تلاش کنید.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="w-full border-0 shadow-none">
      <CardHeader className="pb-2 text-center">
        <CardTitle className="text-xl">ساخت حساب کاربری</CardTitle>
        <p className="text-sm text-muted-foreground">برای شروع، شمارهٔ همراه خود را وارد کنید.</p>
      </CardHeader>
      <CardContent>
        {error && <Alert variant="destructive" className="mb-4"><AlertIcon><KeenIcon icon="information-2" className="text-base" /></AlertIcon><AlertDescription>{error}</AlertDescription></Alert>}
        <form onSubmit={sendOtp} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="mobile" variant="primary">شمارهٔ همراه</Label>
            <Input id="mobile" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" className="text-left" placeholder="09123456789" value={mobile} onChange={(event) => setMobile(event.target.value)} required />
          </div>
          <Button type="submit" variant="primary" className="w-full" disabled={loading}>
            {loading ? 'در حال ارسال کد...' : 'دریافت کد تأیید'}
          </Button>
        </form>
        <p className="mt-5 text-center text-sm text-muted-foreground">
          حساب دارید؟ <Link className="font-medium text-primary" href="/login">وارد شوید</Link>
        </p>
      </CardContent>
    </Card>
  )
}
