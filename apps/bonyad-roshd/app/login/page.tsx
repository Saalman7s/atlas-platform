'use client'

import { FormEvent, useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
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
    const identifier = String(form.get('identifier') ?? '')
    const password = String(form.get('password') ?? '')
    if (!identifier || !password) {
      setError('ایمیل/شمارهٔ موبایل و رمز عبور الزامی است')
      setLoading(false)
      return
    }

    const result = await signIn('password', {
      identifier,
      password,
      redirect: false,
    })
    setLoading(false)

    if (result?.error) {
      setError(result.error)
      return
    }
    router.push('/dashboard')
    router.refresh()
  }

  return (
    <Card className="w-full border-0 shadow-none">
      <CardHeader className="text-center pb-2">
        <CardTitle className="text-xl">ورود به سامانه</CardTitle>
        <p className="text-muted-foreground text-sm">ایمیل یا شمارهٔ موبایل و رمز عبور خود را وارد کنید</p>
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
            <Label htmlFor="identifier" variant="primary">ایمیل یا موبایل</Label>
            <Input id="identifier" name="identifier" dir="ltr" required className="text-left" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password" variant="primary">رمز عبور</Label>
            <Input id="password" name="password" type="password" dir="ltr" required className="text-left" />
          </div>
          <Button type="submit" variant="primary" className="w-full" disabled={loading}>
            {loading ? 'در حال ورود...' : 'ورود'}
          </Button>
        </form>
        <p className="mt-5 text-center text-sm text-muted-foreground">حساب ندارید؟ <Link className="font-medium text-primary" href="/signup">ثبت‌نام با شمارهٔ همراه</Link></p>
      </CardContent>
    </Card>
  )
}
