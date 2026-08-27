'use client'

// Adapted from apps/etebar/app/(auth)/login/page.tsx — simplified to a single
// email/password step. OTP, registration, and password-reset flows are
// intentionally not ported (not needed for bazaar's phase-0 login).
import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Alert, AlertIcon, AlertDescription } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'

export default function LoginPage() {
  const router = useRouter()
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
      router.push('/dashboard')
      router.refresh()
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="block w-full space-y-5">
      <div className="space-y-1.5 pb-3">
        <h1 className="text-2xl font-semibold tracking-tight text-center">ورود به سامانه</h1>
        <p className="text-muted-foreground text-sm text-center">ایمیل و رمز عبور خود را وارد کنید</p>
      </div>

      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertIcon><KeenIcon icon="information-2" className="text-base" /></AlertIcon>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="email" variant="primary">ایمیل</Label>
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
          <Label htmlFor="password" variant="primary">رمز عبور</Label>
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
          {loading ? 'در حال ورود...' : 'ورود به سامانه'}
        </Button>
      </form>
    </div>
  )
}
