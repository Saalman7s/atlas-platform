// Source: apps/mizban/app/login/page.tsx — فیلد username با mobile جایگزین شد
// چون CredentialsProvider('password') در lib/auth.ts روی mobile/password است
// (الگوی وکیل‌یار، نه میزبان — رجوع به کارت ۵ PACK.md).
'use client'

import { useState, FormEvent } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Alert, AlertIcon, AlertDescription } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'

export default function LoginPage() {
  const router = useRouter()
  const [error, setError] = useState<string>('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setLoading(true)

    const fd = new FormData(e.currentTarget)
    const mobile = fd.get('mobile') as string
    const password = fd.get('password') as string

    if (!mobile || !password) {
      setError('موبایل و رمز عبور الزامی است')
      setLoading(false)
      return
    }

    const result = await signIn('password', {
      mobile,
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
        <p className="text-muted-foreground text-sm">موبایل و رمز عبور خود را وارد کنید</p>
      </CardHeader>
      <CardContent>
        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertIcon>
              <KeenIcon icon="information-2" className="text-base" />
            </AlertIcon>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="mobile" variant="primary">موبایل</Label>
            <Input
              id="mobile"
              name="mobile"
              type="text"
              inputMode="numeric"
              dir="ltr"
              placeholder="09120000000"
              className="text-left"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password" variant="primary">رمز عبور</Label>
            <Input
              id="password"
              name="password"
              type="password"
              dir="ltr"
              placeholder="••••••••"
              className="text-left"
              required
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            className="w-full"
            disabled={loading}
          >
            {loading ? 'در حال ورود...' : 'ورود به سامانه'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
