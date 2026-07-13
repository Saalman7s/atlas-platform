'use client'

// پرسنل بازنشسته در لیست Personnel imported نیستن — به‌جای تطبیق (مثل
// register/personnel/step-1)، خودشون اطلاعات پایه رو وارد می‌کنن.
import { Suspense, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Alert, AlertIcon, AlertDescription } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'

const STORAGE_KEY = 'etebar-personnel-signup'

function RetiredSignupStep1Content() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [nationalCode, setNationalCode] = useState('')
  const [personnelCode, setPersonnelCode] = useState('')
  const [mobile, setMobile] = useState(() => searchParams.get('mobile') ?? '')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await fetch('/api/auth/personnel/retired/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ firstName, lastName, nationalCode, personnelCode, mobile }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setError(data.error ?? 'خطا در ثبت اطلاعات')
        setLoading(false)
        return
      }

      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({
        personnelId: data.personnelId,
        mobile,
        firstName: data.firstName,
        lastName: data.lastName,
        organizationName: data.organizationName,
        retired: true,
      }))
      router.push('/register/personnel/retired/step-2')
    } catch {
      setError('خطای سرور — لطفاً دوباره تلاش کنید')
      setLoading(false)
    }
  }

  return (
    <div className="block w-full space-y-5">
      <div className="space-y-1.5 pb-3">
        <h1 className="text-2xl font-semibold tracking-tight text-center">ثبت‌نام پرسنل بازنشسته</h1>
        <p className="text-muted-foreground text-sm text-center">چون در لیست پرسنل شاغل سازمان نیستید، اطلاعات خودتون رو وارد کنید</p>
      </div>

      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertIcon><KeenIcon icon="information-2" className="text-base" /></AlertIcon>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="firstName" variant="primary">نام</Label>
            <Input id="firstName" value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="نام" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lastName" variant="primary">نام خانوادگی</Label>
            <Input id="lastName" value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="نام خانوادگی" />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="nationalCode" variant="primary">کد ملی</Label>
          <Input id="nationalCode" value={nationalCode} onChange={(e) => setNationalCode(e.target.value.replace(/\D/g, '').slice(0, 10))} maxLength={10} placeholder="کد ملی ۱۰ رقمی" dir="ltr" className="text-left" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="personnelCode" variant="primary">کد پرسنلی (اختیاری)</Label>
          <Input id="personnelCode" value={personnelCode} onChange={(e) => setPersonnelCode(e.target.value)} placeholder="در صورت وجود" dir="ltr" className="text-left" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="mobile" variant="primary">شماره موبایل</Label>
          <Input id="mobile" value={mobile} onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 11))} maxLength={11} placeholder="09xxxxxxxxx" dir="ltr" className="text-left" />
        </div>
        <Button type="submit" variant="primary" className="w-full" disabled={loading}>
          {loading ? 'در حال ثبت...' : 'ادامه'}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        قبلاً ثبت‌نام کرده‌اید؟{' '}
        <Link href="/login" className="text-primary hover:underline font-medium">وارد شوید</Link>
      </p>
    </div>
  )
}

export default function RetiredSignupStep1() {
  return (
    <Suspense fallback={null}>
      <RetiredSignupStep1Content />
    </Suspense>
  )
}
