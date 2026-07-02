// Source: apps/etebar/app/(auth)/login/page.tsx
// فیلد identifier (ایمیل/موبایل) با username جایگزین شد — CredentialsProvider مستأجر
// در lib/auth.ts فقط username/password می‌پذیرد (بدون ثبت‌نام عمومی برای mizban).
'use client'

import { useState, FormEvent } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertIcon, AlertDescription } from '@/components/ui/alert'
import { KeenIcon } from '@/components/ui/keenicons'

export default function LoginPage() {
  const router = useRouter()
  const [error, setError] = useState<string>('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setLoading(true)

    const fd = new FormData(e.currentTarget)
    const username = fd.get('username') as string
    const password = fd.get('password') as string

    if (!username || !password) {
      setError('نام کاربری و رمز عبور الزامی است')
      setLoading(false)
      return
    }

    const result = await signIn('password', {
      username,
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
        <p className="text-muted-foreground text-sm">نام کاربری و رمز عبور خود را وارد کنید</p>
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
            <Label htmlFor="username" variant="primary">نام کاربری</Label>
            <Input
              id="username"
              name="username"
              type="text"
              dir="ltr"
              placeholder="username"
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
