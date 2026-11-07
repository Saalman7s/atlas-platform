'use client'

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
import { toJalaliBirthDate, toLatinDigits } from '@atlas/kyc/utils'
import { useEnrollmentStatus } from '@/hooks/use-enrollment-status'

const STORAGE_KEY = 'etebar-personnel-signup'
const MOBILE_REGEX = /^09\d{9}$/

/** Only allow relative same-origin paths — no absolute URLs, no protocol-relative //evil.com */
function isSafeRedirect(url: string): boolean {
  return url.startsWith('/') && !url.startsWith('//') && !/[\\\u0000-\u001f]|%5c/i.test(url)
}

function PersonnelSignupStep1Content() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { t } = useTranslation()
  const { data: enrollment, isLoading: enrollmentLoading } = useEnrollmentStatus()
  const mobile = searchParams.get('mobile') ?? ''
  const rawCallback = searchParams.get('callbackUrl') ?? ''
  const callbackUrl = isSafeRedirect(rawCallback) ? rawCallback : '/dashboard'
  const [nationalCode, setNationalCode] = useState('')
  const [birthDate, setBirthDate] = useState('')
  const [consent, setConsent] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!MOBILE_REGEX.test(mobile)) {
      router.replace('/login')
    }
  }, [mobile, router])

  const nationalCodeValid = /^\d{10}$/.test(nationalCode)
  const birthDateJalali = birthDate ? toJalaliBirthDate(new Date(birthDate)) : ''

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const verifyRes = await fetch('/api/auth/personnel/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nationalCode,
          mobile,
          birthDate: birthDateJalali,
          consent,
        }),
      })
      const verifyData = await verifyRes.json()
      if (!verifyRes.ok || !verifyData.success) {
        // مهلت ثبت‌نام بسته شد در حین باز بودن فرم
        if (verifyData.code === 'ENROLLMENT_CLOSED') {
          setError(verifyData.error || 'مهلت ثبت‌نام به پایان رسیده است.')
          setLoading(false)
          return
        }
        const messages: Record<string, string> = {
          NOT_IN_ROSTER: 'شما در فهرست پرسنل سامانه نیستید — با مدیریت تماس بگیرید.',
          PERSONNEL_INACTIVE: 'حساب پرسنلی شما غیرفعال است — با مدیریت تماس بگیرید',
          // همان موبایلِ قبلی — برای موبایل تازه، MOBILE_MISMATCH دیگر برگردانده نمی‌شود؛ شاهکار
          // + ثبت احوال تصمیم می‌گیرند (ETB-M15-06 تصمیم ۱/۴؛ کد زیر برای همان‌مسیر قدیمی حفظ شد)
          ALREADY_REGISTERED: 'قبلاً برای این پرسنل ثبت‌نام انجام شده — وارد شوید',
        }
        setError(verifyData.message || messages[verifyData.error] || t('identity.outcomes.GENERIC'))
        setLoading(false)
        return
      }

      const otpRes = await fetch('/api/auth/personnel/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ personnelId: verifyData.personnelId, mobile, nationalCode, birthDate: birthDateJalali }),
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
        organizationName: verifyData.organizationName,
        nationalCode,
        birthDate: birthDateJalali,
        attendanceStatus: verifyData.attendanceStatus ?? null,
        callbackUrl,
      }))
      router.push('/register/personnel/step-2')
    } catch {
      setError('خطای سرور — لطفاً دوباره تلاش کنید')
      setLoading(false)
    }
  }

  // نمایش skeleton در حین بارگذاری وضعیت مهلت (جلوگیری از flash فرم)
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
          <h1 className="text-2xl font-semibold tracking-tight text-center">ثبت‌نام پرسنل</h1>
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
        <h1 className="text-2xl font-semibold tracking-tight text-center">ثبت‌نام پرسنل</h1>
        <p className="text-muted-foreground text-sm text-center">اطلاعات هویتی خود را وارد کنید</p>
        <p className="text-muted-foreground text-xs text-center">نام و نام‌خانوادگی شما از ثبت احوال خوانده می‌شود — لازم نیست وارد کنید.</p>
      </div>

      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertIcon><KeenIcon icon="information-2" className="text-base" /></AlertIcon>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="nationalCode" variant="primary">{t('identity.fields.nationalCode')}</Label>
            <Input
              id="nationalCode"
              value={nationalCode}
              onChange={(e) => setNationalCode(toLatinDigits(e.target.value).replace(/\D/g, '').slice(0, 10))}
              maxLength={10}
              placeholder="کد ملی ۱۰ رقمی"
              dir="ltr"
              className="text-left"
              data-testid="signup-national-code"
            />
          </div>
          <div className="space-y-1.5" data-testid="signup-birth-date">
            <Label variant="primary">{t('identity.fields.birthDate')}</Label>
            <JalaliDatePicker value={birthDate} onChange={setBirthDate} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mobile" variant="primary">شماره موبایل</Label>
            <Input id="mobile" value={mobile} disabled dir="ltr" className="text-left" />
            <p className="text-xs text-muted-foreground">این شماره به نام شما در سامانه ثبت خواهد شد — حتماً از موبایل شخصی خودتان استفاده کنید</p>
          </div>
          <label className="flex items-start gap-2 text-sm cursor-pointer">
            <Checkbox checked={consent} onCheckedChange={(v) => setConsent(v === true)} className="mt-0.5" data-testid="signup-consent" />
            <span>{t('identity.consent.label')}</span>
          </label>
          <Button
            type="submit"
            variant="primary"
            className="w-full"
            disabled={
              loading ||
              !MOBILE_REGEX.test(mobile) ||
              !nationalCodeValid ||
              !birthDate ||
              !consent
            }
            data-testid="signup-submit"
          >
            {loading ? 'در حال بررسی...' : 'ادامه'}
          </Button>
      </form>
      <p className="text-center text-sm text-muted-foreground">
        قبلاً ثبت‌نام کرده‌اید؟{' '}
        <Link href="/login" className="text-primary hover:underline font-medium">وارد شوید</Link>
      </p>
    </div>
  )
}

export default function PersonnelSignupStep1() {
  return (
    <Suspense fallback={null}>
      <PersonnelSignupStep1Content />
    </Suspense>
  )
}
