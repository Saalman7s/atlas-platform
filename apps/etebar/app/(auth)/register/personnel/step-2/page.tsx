'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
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
  firstName: string
  lastName: string
  organizationName: string
}

export default function PersonnelSignupStep2() {
  const router = useRouter()
  const [state, setState] = useState<SignupState | null>(null)
  const [otpCode, setOtpCode] = useState('')
  const [error, setError] = useState('')
  const [resending, setResending] = useState(false)

  useEffect(() => {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) {
      router.replace('/register/personnel/step-1')
      return
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from sessionStorage
    setState(JSON.parse(raw))
  }, [router])

  async function handleResend() {
    if (!state) return
    setResending(true)
    setError('')
    try {
      const res = await fetch('/api/auth/personnel/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ personnelId: state.personnelId, mobile: state.mobile }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) setError(data.error ?? 'خطا در ارسال مجدد کد')
    } finally {
      setResending(false)
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!/^\d{6}$/.test(otpCode)) {
      setError('کد تایید باید ۶ رقم باشد')
      return
    }
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, otpCode }))
    router.push('/register/personnel/step-3')
  }

  if (!state) return null

  return (
    <Card className="w-full">
      <CardHeader className="text-center pb-2">
        <CardTitle className="text-xl">تایید شماره موبایل</CardTitle>
        <p className="text-muted-foreground text-sm">کد ۶ رقمی ارسال‌شده به {state.mobile} را وارد کنید</p>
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
            <Label htmlFor="otpCode" variant="primary">کد تایید</Label>
            <Input
              id="otpCode"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              maxLength={6}
              inputMode="numeric"
              placeholder="۶ رقم"
              dir="ltr"
              className="text-center tracking-[0.5em] text-lg"
            />
          </div>
          <Button type="submit" variant="primary" className="w-full">ادامه</Button>
          <Button type="button" variant="outline" className="w-full" onClick={handleResend} disabled={resending}>
            {resending ? 'در حال ارسال...' : 'ارسال مجدد کد'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
