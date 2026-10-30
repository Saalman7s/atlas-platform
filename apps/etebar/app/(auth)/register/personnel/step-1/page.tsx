'use client'

import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Alert, AlertIcon, AlertDescription } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { RadioGroup, RadioGroupItem } from '@atlas/ui'
import { Checkbox } from '@atlas/ui'
import { JalaliDatePicker } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/hooks/useTranslation'
import { toJalaliBirthDate } from '@atlas/kyc/utils'
import { useEnrollmentStatus } from '@/hooks/use-enrollment-status'

const STORAGE_KEY = 'etebar-personnel-signup'
const MOBILE_REGEX = /^09\d{9}$/

/** Only allow relative same-origin paths — no absolute URLs, no protocol-relative //evil.com */
function isSafeRedirect(url: string): boolean {
  return url.startsWith('/') && !url.startsWith('//') && !/[\\\u0000-\u001f]|%5c/i.test(url)
}

type Mode = 'CODE' | 'NATIONAL'

const MODE_OPTIONS: Array<{ value: Mode; icon: string; title: string; description: string }> = [
  { value: 'CODE', icon: 'badge', title: 'پرسنل رسمی یا قراردادی', description: 'ورود با کد پرسنلی سازمانی' },
  { value: 'NATIONAL', icon: 'profile-circle', title: 'پرسنل ارکان ثالث', description: 'ورود با کد ملی' },
]

function PersonnelSignupStep1Content() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { t } = useTranslation()
  const { data: enrollment, isLoading: enrollmentLoading } = useEnrollmentStatus()
  const mobile = searchParams.get('mobile') ?? ''
  const rawCallback = searchParams.get('callbackUrl') ?? ''
  const callbackUrl = isSafeRedirect(rawCallback) ? rawCallback : '/dashboard'
  const [mode, setMode] = useState<Mode | null>(null)
  const [personnelCode, setPersonnelCode] = useState('')
  const [nationalCode, setNationalCode] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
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
    if (!mode) return
    setError('')
    setLoading(true)
    try {
      const verifyRes = await fetch('/api/auth/personnel/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          ...(mode === 'CODE' ? { personnelCode } : {}),
          nationalCode,
          firstName,
          lastName,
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
          PERSONNEL_NOT_FOUND: 'اطلاعات وارد شده با سوابق سازمانی مطابقت ندارد — کد و نام و نام‌خانوادگی را دقیق بررسی کنید',
          PERSONNEL_INACTIVE: 'حساب پرسنلی شما غیرفعال است — با مدیریت تماس بگیرید',
          ALREADY_REGISTERED: 'قبلاً برای این پرسنل ثبت‌نام انجام شده — وارد شوید',
          MOBILE_MISMATCH: 'این کد قبلاً با شماره موبایل دیگری ثبت شده — با مدیریت تماس بگیرید',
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
        firstName: verifyData.firstName,
        lastName: verifyData.lastName,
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
        <p className="text-muted-foreground text-sm text-center">اطلاعات هویتی خود را طبق سوابق سازمانی وارد کنید</p>
      </div>

      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertIcon><KeenIcon icon="information-2" className="text-base" /></AlertIcon>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label variant="primary">نوع همکاری شما با سازمان</Label>
            <RadioGroup
              value={mode ?? ''}
              onValueChange={(v) => setMode(v as Mode)}
              className="grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              {MODE_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  htmlFor={`mode-${opt.value}`}
                  className={cn(
                    'relative flex flex-col gap-1 rounded-lg border border-input p-3.5 cursor-pointer transition-colors hover:border-primary/50',
                    'has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5 has-[[data-state=checked]]:ring-1 has-[[data-state=checked]]:ring-primary',
                  )}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center justify-center size-9 rounded-full bg-muted">
                      <KeenIcon icon={opt.icon} className="text-base text-primary" />
                    </div>
                    <RadioGroupItem value={opt.value} id={`mode-${opt.value}`} />
                  </div>
                  <span className="text-sm font-medium mt-1">{opt.title}</span>
                  <span className="text-xs text-muted-foreground">{opt.description}</span>
                </label>
              ))}
            </RadioGroup>
          </div>

          {mode && (
            <>
              {mode === 'CODE' && (
                <div className="space-y-1.5">
                  <Label htmlFor="personnelCode" variant="primary">کد پرسنلی</Label>
                  <Input id="personnelCode" value={personnelCode} onChange={(e) => setPersonnelCode(e.target.value)} placeholder="کد پرسنلی سازمانی" dir="ltr" className="text-left" data-testid="signup-personnel-code" />
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="nationalCode" variant="primary">{t('identity.fields.nationalCode')}</Label>
                <Input
                  id="nationalCode"
                  value={nationalCode}
                  onChange={(e) => setNationalCode(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  maxLength={10}
                  placeholder="کد ملی ۱۰ رقمی"
                  dir="ltr"
                  className="text-left"
                  data-testid="signup-national-code"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="firstName" variant="primary">نام</Label>
                  <Input id="firstName" value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="طبق سوابق سازمانی" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="lastName" variant="primary">نام‌خانوادگی</Label>
                  <Input id="lastName" value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="طبق سوابق سازمانی" />
                </div>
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
                  !firstName.trim() ||
                  !lastName.trim() ||
                  !nationalCodeValid ||
                  !birthDate ||
                  !consent ||
                  (mode === 'CODE' && !personnelCode.trim())
                }
                data-testid="signup-submit"
              >
                {loading ? 'در حال بررسی...' : 'ادامه'}
              </Button>
            </>
          )}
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
