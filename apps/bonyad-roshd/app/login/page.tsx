'use client'

import { FormEvent, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Alert, AlertDescription, AlertIcon, Button, Card, CardContent, CardHeader, CardTitle, Input, KeenIcon, Label } from '@atlas/ui'

export default function LoginPage() {
  const router = useRouter()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setLoading(true)

    const form = new FormData(event.currentTarget)
    const mobile = String(form.get('mobile') ?? '')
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
        <p className="text-muted-foreground text-sm">شمارهٔ موبایل خود را وارد کنید تا کد یکبارمصرف بله برایتان ارسال شود.</p>
      </CardHeader>
      <CardContent>
        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertIcon><KeenIcon icon="information-2" className="text-base" /></AlertIcon>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="mobile" variant="primary">شمارهٔ موبایل</Label>
            <Input id="mobile" name="mobile" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" required placeholder="09123456789" className="text-left" />
          </div>
          <Button type="submit" variant="primary" className="w-full" disabled={loading}>
            {loading ? 'در حال ارسال کد...' : 'دریافت کد ورود'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
