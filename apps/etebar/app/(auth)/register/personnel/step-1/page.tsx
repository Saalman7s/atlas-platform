'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Alert, AlertIcon, AlertDescription } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'

const STORAGE_KEY = 'etebar-personnel-signup'

export default function PersonnelSignupStep1() {
  const router = useRouter()
  const [personnelCode, setPersonnelCode] = useState('')
  const [nationalCode, setNationalCode] = useState('')
  const [mobile, setMobile] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const verifyRes = await fetch('/api/auth/personnel/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ personnelCode, nationalCode, mobile }),
      })
      const verifyData = await verifyRes.json()
      if (!verifyRes.ok || !verifyData.success) {
        const messages: Record<string, string> = {
          PERSONNEL_NOT_FOUND: 'شما در لیست پرسنل یافت نشدید — با مدیریت تماس بگیرید',
          PERSONNEL_INACTIVE: 'حساب پرسنلی شما غیرفعال است — با مدیریت تماس بگیرید',
          ALREADY_REGISTERED: 'قبلاً برای این پرسنل ثبت‌نام انجام شده — وارد شوید',
        }
        setError(messages[verifyData.error] ?? 'اطلاعات وارد شده مطابقت ندارد')
        setLoading(false)
        return
      }

      const otpRes = await fetch('/api/auth/personnel/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ personnelId: verifyData.personnelId, mobile }),
      })
      const otpData = await otpRes.json()
      if (!otpRes.ok || !otpData.success) {
        setError(otpData.error ?? 'خطا در ارسال کد تایید')
        setLoading(false)
        return
      }

      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({
        personnelId: verifyData.personnelId,
        mobile,
        firstName: verifyData.firstName,
        lastName: verifyData.lastName,
        organizationName: verifyData.organizationName,
      }))
      router.push('/register/personnel/step-2')
    } catch {
      setError('خطای سرور — لطفاً دوباره تلاش کنید')
      setLoading(false)
    }
  }

  return (
    <Card className="w-full">
      <CardHeader className="text-center pb-2">
        <CardTitle className="text-xl">ثبت‌نام پرسنل</CardTitle>
        <p className="text-muted-foreground text-sm">اطلاعات هویتی خود را طبق سوابق سازمانی وارد کنید</p>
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
            <Label htmlFor="personnelCode" variant="primary">کد پرسنلی</Label>
            <Input id="personnelCode" value={personnelCode} onChange={(e) => setPersonnelCode(e.target.value)} placeholder="کد پرسنلی سازمانی" dir="ltr" className="text-left" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="nationalCode" variant="primary">کد ملی</Label>
            <Input id="nationalCode" value={nationalCode} onChange={(e) => setNationalCode(e.target.value)} maxLength={10} placeholder="کد ملی ۱۰ رقمی" dir="ltr" className="text-left" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mobile" variant="primary">شماره موبایل</Label>
            <Input id="mobile" value={mobile} onChange={(e) => setMobile(e.target.value)} maxLength={11} placeholder="09xxxxxxxxx" dir="ltr" className="text-left" />
            <p className="text-xs text-muted-foreground">باید با شماره موبایل ثبت‌شده در سوابق سازمانی یکسان باشد</p>
          </div>
          <Button type="submit" variant="primary" className="w-full" disabled={loading}>
            {loading ? 'در حال بررسی...' : 'ادامه'}
          </Button>
        </form>
        <p className="mt-5 text-center text-sm text-muted-foreground">
          قبلاً ثبت‌نام کرده‌اید؟{' '}
          <Link href="/login" className="text-primary hover:underline font-medium">وارد شوید</Link>
        </p>
      </CardContent>
    </Card>
  )
}
