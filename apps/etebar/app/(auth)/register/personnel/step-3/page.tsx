'use client'

import { useEffect, useState } from 'react'
import { clearSignupState, loadSignupState } from '@/lib/registration/signup-storage'
import { useRouter } from 'next/navigation'
import { signIn } from 'next-auth/react'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Alert, AlertIcon, AlertContent, AlertTitle, AlertDescription } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { useTranslation } from '@/hooks/useTranslation'


interface SignupState {
  personnelId: string
  mobile: string
  otpCode: string
  nationalCode: string
  birthDate: string
  attendanceStatus?: string | null
  callbackUrl?: string
}

export default function PersonnelSignupStep3() {
  const router = useRouter()
  const { t } = useTranslation()
  const [state, setState] = useState<SignupState | null>(null)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const stored = loadSignupState<SignupState & { otpCode?: string }>()
    if (!stored) {
      router.replace('/register/personnel/step-1')
      return
    }
    const parsed = stored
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
        body: JSON.stringify({
          personnelId: state.personnelId,
          mobile: state.mobile,
          otpCode: state.otpCode,
          password,
          nationalCode: state.nationalCode,
          birthDate: state.birthDate,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setError(data.error ?? 'خطا در ثبت‌نام')
        setLoading(false)
        return
      }

      clearSignupState()

      // فرد «غیبت» (§۷.۳): ثبت‌نام و احراز هویت کامل شده، ولی ورود خودکار نه —
      // منبع مرجع پاسخ `register` است، نه `attendanceStatus` مرحلهٔ ۱
      if (data.signInBlocked === 'ABSENT') {
        router.push('/register/personnel/success?absent=1')
        return
      }

      const signInResult = await signIn('password', { identifier: state.mobile, password, redirect: false })
      setLoading(false)

      if (signInResult?.error) {
        router.push('/register/personnel/success')
        return
      }
      router.push(state.callbackUrl ?? '/dashboard')
      router.refresh()
    } catch {
      setError('خطای سرور — لطفاً دوباره تلاش کنید')
      setLoading(false)
    }
  }

  if (!state) return null

  return (
    <div className="block w-full space-y-5">
      <div className="space-y-1.5 pb-3">
        <h1 className="text-2xl font-semibold tracking-tight text-center">تعیین رمز عبور</h1>
        <p className="text-muted-foreground text-sm text-center">آخرین مرحله — رمز عبور حساب خود را تعیین کنید</p>
      </div>

      {state.attendanceStatus === 'ABSENT' && (
        <Alert variant="warning" className="mb-4" data-testid="signup-absent-notice">
          <AlertIcon><KeenIcon icon="information-2" className="text-base" /></AlertIcon>
          <AlertContent>
            <AlertTitle>{t('identity.absentNotice.title')}</AlertTitle>
            <AlertDescription>{t('identity.absentNotice.description')}</AlertDescription>
          </AlertContent>
        </Alert>
      )}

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
        <Button type="submit" variant="primary" className="w-full" disabled={loading} data-testid="signup-step3-submit">
          {loading ? 'در حال ثبت‌نام...' : 'تکمیل ثبت‌نام'}
        </Button>
      </form>
    </div>
  )
}
