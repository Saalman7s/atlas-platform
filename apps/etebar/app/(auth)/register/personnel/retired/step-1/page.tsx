'use client'

// پرسنل بازنشسته در لیست Personnel imported نیستن — به‌جای تطبیق (مثل
// register/personnel/step-1)، خودشون اطلاعات پایه رو وارد می‌کنن.
// شماره موبایل قبلاً در صفحه‌ی /login گرفته شده و از طریق query param میاد اینجا —
// دیگه فیلد قابل‌ویرایش برای اون نمی‌ذاریم چون باعث اشتباه (وارد کردن شماره‌ی متفاوت) می‌شد.
import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Alert, AlertIcon, AlertDescription } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { Checkbox } from '@atlas/ui'
import { JalaliDatePicker } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { useTranslation } from '@/hooks/useTranslation'
import { toJalaliBirthDate } from '@atlas/kyc/utils'
import { useEnrollmentStatus } from '@/hooks/use-enrollment-status'

const STORAGE_KEY = 'etebar-personnel-signup'
const MOBILE_REGEX = /^09\d{9}$/

/** Only allow relative same-origin paths — no absolute URLs, no protocol-relative //evil.com */
function isSafeRedirect(url: string): boolean {
  return url.startsWith('/') && !url.startsWith('//') && !/[\\\u0000-\u001f]|%5c/i.test(url)
}

function RetiredSignupStep1Content() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { t } = useTranslation()
  const { data: enrollment, isLoading: enrollmentLoading } = useEnrollmentStatus()
  const mobile = searchParams.get('mobile') ?? ''
  const rawCallback = searchParams.get('callbackUrl') ?? ''
  const callbackUrl = isSafeRedirect(rawCallback) ? rawCallback : '/dashboard'
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [nationalCode, setNationalCode] = useState('')
  const [personnelCode, setPersonnelCode] = useState('')
  const [birthDate, setBirthDate] = useState('')
  const [consent, setConsent] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!MOBILE_REGEX.test(mobile)) {
      router.replace('/login')
    }
  }, [mobile, router])

  const birthDateJalali = birthDate ? toJalaliBirthDate(new Date(birthDate)) : ''

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await fetch('/api/auth/personnel/retired/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ firstName, lastName, nationalCode, personnelCode, mobile, birthDate: birthDateJalali, consent }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setError(data.message || data.error || 'خطا در ثبت اطلاعات')
        setLoading(false)
        return
      }

      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({
        personnelId: data.personnelId,
        mobile,
        firstName: data.firstName,
        lastName: data.lastName,
        organizationName: data.organizationName,
        birthDate: birthDateJalali,
        retired: true,
        callbackUrl,
      }))
      router.push('/register/personnel/retired/step-2')
    } catch {
      setError('خطای سرور — لطفاً دوباره تلاش کنید')
      setLoading(false)
    }
  }

  // نمایش skeleton در حین بارگذاری وضعیت مهلت
  if (enrollmentLoading) {
    return (
      <div className="block w-full space-y-5">
        <Skeleton className="h-8 w-2/3 mx-auto rounded" />
        <Skeleton className="h-4 w-1/2 mx-auto rounded" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    )
  }

  // مهلت ثبت‌نام بسته است — فرم نمایش داده نمی‌شود
  if (enrollment?.registrationClosed) {
    return (
      <div className="block w-full space-y-5">
        <div className="space-y-1.5 pb-3">
          <h1 className="text-2xl font-semibold tracking-tight text-center">ثبت‌نام پرسنل بازنشسته</h1>
        </div>
        <Alert variant="destructive" data-testid="enrollment-closed-banner">
          <AlertIcon><KeenIcon icon="information-2" className="text-base" /></AlertIcon>
          <AlertDescription>{enrollment.message}</AlertDescription>
        </Alert>
        <p className="text-center text-sm text-muted-foreground">
          قبلاً ثبت‌نام کرده‌اید؟{' '}
          <Link href="/login" className="text-primary hover:underline font-medium">وارد شوید</Link>
        </p>
      </div>
    )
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
        <div className="space-y-1.5" data-testid="retired-birth-date">
          <Label variant="primary">{t('identity.fields.birthDate')}</Label>
          <JalaliDatePicker value={birthDate} onChange={setBirthDate} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="mobile" variant="primary">شماره موبایل</Label>
          <Input id="mobile" value={mobile} disabled dir="ltr" className="text-left" />
        </div>
        <label className="flex items-start gap-2 text-sm cursor-pointer">
          <Checkbox checked={consent} onCheckedChange={(v) => setConsent(v === true)} className="mt-0.5" data-testid="retired-consent" />
          <span>{t('identity.consent.label')}</span>
        </label>
        <Button
          type="submit"
          variant="primary"
          className="w-full"
          disabled={loading || !MOBILE_REGEX.test(mobile) || !birthDate || !consent}
          data-testid="retired-submit"
        >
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
