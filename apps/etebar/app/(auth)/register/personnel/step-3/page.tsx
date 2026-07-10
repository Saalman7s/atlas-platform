'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { signIn } from 'next-auth/react'
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Alert, AlertIcon, AlertDescription } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'

const STORAGE_KEY = 'etebar-personnel-signup'

interface SignupState {
  personnelId: string
  mobile: string
  otpCode: string
}

export default function PersonnelSignupStep3() {
  const router = useRouter()
  const [state, setState] = useState<SignupState | null>(null)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) {
      router.replace('/register/personnel/step-1')
      return
    }
    const parsed = JSON.parse(raw)
    if (!parsed.otpCode) {
      router.replace('/register/personnel/step-2')
      return
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from sessionStorage
    setState(parsed)
  }, [router])

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (password.length < 6) { setError('رمز عبور باید حداقل ۶ کاراکتر باشد'); return }
    if (password !== confirmPassword) { setError('رمز عبور و تکرار آن یکسان نیستند'); return }
    if (!state) return

    setLoading(true)
    try {
      const res = await fetch('/api/auth/personnel/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ personnelId: state.personnelId, mobile: state.mobile, otpCode: state.otpCode, password }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setError(data.error ?? 'خطا در ثبت‌نام')
        setLoading(false)
        return
      }

      sessionStorage.removeItem(STORAGE_KEY)

      const signInResult = await signIn('password', { identifier: state.mobile, password, redirect: false })
      setLoading(false)

      if (signInResult?.error) {
        router.push('/register/personnel/success')
        return
      }
      router.push('/dashboard')
      router.refresh()
    } catch {
      setError('خطای سرور — لطفاً دوباره تلاش کنید')
      setLoading(false)
    }
  }

  if (!state) return null

  return (
    <Card className="w-full">
      <CardHeader className="text-center pb-2">
        <CardTitle className="text-xl">تعیین رمز عبور</CardTitle>
        <p className="text-muted-foreground text-sm">آخرین مرحله — رمز عبور حساب خود را تعیین کنید</p>
      </CardHeader>
      <CardContent>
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
            <p className="text-xs text-muted-foreground">حداقل ۶ کاراکتر</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="confirmPassword" variant="primary">تکرار رمز عبور</Label>
            <Input id="confirmPassword" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} dir="ltr" className="text-left" placeholder="••••••••" />
          </div>
          <Button type="submit" variant="primary" className="w-full" disabled={loading}>
            {loading ? 'در حال ثبت‌نام...' : 'تکمیل ثبت‌نام'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
