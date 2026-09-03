// Source: apps/bazaar/app/(auth)/login/page.tsx
'use client'

import { Suspense, useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Alert, AlertDescription, AlertIcon, Button, Input, KeenIcon, Label } from '@atlas/ui'

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  // middleware مسیر اصلی را در callbackUrl می‌گذارد تا بعد از ورود کاربر دقیقاً به
  // همان‌جا برگردد، نه همیشه به داشبورد.
  const callbackUrl = searchParams.get('callbackUrl') || '/dashboard'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const result = await signIn('password', { identifier: email, password, redirect: false })
      if (result?.error) {
        let message = 'ایمیل یا رمز عبور اشتباه است'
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
        <h1 className="text-2xl font-semibold tracking-tight text-center">ورود به کالاپیکس</h1>
        <p className="text-muted-foreground text-sm text-center">ایمیل و رمز عبور خود را وارد کنید</p>
      </div>

      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertIcon>
            <KeenIcon icon="information-2" className="text-base" />
          </AlertIcon>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="email" variant="primary">
            ایمیل
          </Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            dir="ltr"
            className="text-left"
            placeholder="you@example.com"
            autoFocus
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password" variant="primary">
            رمز عبور
          </Label>
          <Input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            dir="ltr"
            className="text-left"
            placeholder="••••••••"
            required
          />
        </div>
        <Button type="submit" variant="primary" className="w-full" disabled={loading}>
          {loading ? 'در حال ورود...' : 'ورود'}
        </Button>
      </form>
    </div>
  )
}

export default function LoginPage() {
  // useSearchParams در App Router باید داخل Suspense باشد وگرنه کل صفحه
  // client-side render می‌شود و build هشدار می‌دهد.
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  )
}
