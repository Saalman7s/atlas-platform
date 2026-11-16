'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { FileUpload } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { Alert, AlertDescription } from '@atlas/ui'
import { JalaliDatePicker } from '@atlas/ui'
import { useTranslation } from '@/hooks/useTranslation'
import { IdentityVerificationCard } from './_components/identity-verification-card'
import { MobileChangeDialog } from './_components/mobile-change-dialog'
import { IdentityProblemsBanner, type IdentityProblem } from '@/components/shared/identity-problems-banner'
import type { IdentityStatus } from '@/lib/identity/status'
import { IRAN_PROVINCES, citiesOfProvince, withCurrent } from '@/lib/constants/iran-geo'

interface ProfileData {
  firstName: string
  lastName: string
  nationalCode: string | null
  nationalCodeLocked: boolean
  // ETB-M24: از سرور می‌آید (`isIdentityCurrent`/`isFatherNameLocked` واقعی روی snapshot کامل) —
  // `identityStatus === 'VERIFIED'` کافی نیست چون شاهکار را هم لازم دارد و این دو فیلد فقط به
  // ثبت احوال وابسته‌اند
  birthDateLocked: boolean
  fatherNameLocked: boolean
  mobile: string | null
  fatherName: string | null
  birthDate: string | null
  idIssuePlace: string | null
  workPlace: string | null
  employmentStatus: string | null
  idBookletNumber: string | null
  phone: string | null
  emergencyPhone: string | null
  address: string | null
  province: string | null
  city: string | null
  postalCode: string | null
  idBookletImageUrl: string | null
  nationalCardImageUrl: string | null
  profileComplete: boolean
  missingFields: string[]
  identityStatus: IdentityStatus
  identityVerifiedAt: string | null
  mobileVerifiedAt: string | null
  identityProblems: IdentityProblem[]
}

export default function CompleteProfilePage() {
  const router = useRouter()
  const { t } = useTranslation()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [profile, setProfile] = useState<ProfileData | null>(null)
  const [showMobileChange, setShowMobileChange] = useState(false)

  const [fatherName, setFatherName] = useState('')
  const [birthDate, setBirthDate] = useState('')
  const [idIssuePlace, setIdIssuePlace] = useState('')
  const [workPlace, setWorkPlace] = useState('')
  const [idBookletNumber, setIdBookletNumber] = useState('')
  const [phone, setPhone] = useState('')
  const [emergencyPhone, setEmergencyPhone] = useState('')
  const [address, setAddress] = useState('')
  const [province, setProvince] = useState('')
  const [city, setCity] = useState('')
  const [postalCode, setPostalCode] = useState('')
  const [idBookletImageUrl, setIdBookletImageUrl] = useState('')
  const [nationalCardImageUrl, setNationalCardImageUrl] = useState('')

  function loadProfile() {
    return fetch('/api/personnel/me')
      .then((r) => r.json())
      .then((res) => {
        if (!res.success) { toast.error(res.error ?? 'خطا در دریافت اطلاعات'); return }
        const d = res.data as ProfileData
        setProfile(d)
        setFatherName(d.fatherName ?? '')
        setBirthDate(d.birthDate ? d.birthDate.slice(0, 10) : '')
        setIdIssuePlace(d.idIssuePlace ?? '')
        // SHAREHOLDER_REGISTER.md §۳.۳: بازنشسته‌ها پیش‌فرض «بازنشسته» می‌گیرند
        setWorkPlace(d.workPlace ?? (d.employmentStatus === 'RETIRED' ? 'بازنشسته' : ''))
        setIdBookletNumber(d.idBookletNumber ?? '')
        setPhone(d.phone ?? '')
        setEmergencyPhone(d.emergencyPhone ?? '')
        setAddress(d.address ?? '')
        setProvince(d.province ?? '')
        setCity(d.city ?? '')
        setPostalCode(d.postalCode ?? '')
        setIdBookletImageUrl(d.idBookletImageUrl ?? '')
        setNationalCardImageUrl(d.nationalCardImageUrl ?? '')
      })
      .catch(() => toast.error('خطا در دریافت اطلاعات'))
  }

  useEffect(() => {
    loadProfile().finally(() => setLoading(false))
  }, [])

  // ETB-M24: از سرور می‌آید — فقط به تأیید ثبت احوال وابسته‌اند، نه به وضعیت کلی `VERIFIED`
  // (که شاهکار را هم لازم دارد؛ کسی که سیم‌کارتش را از دست داده نباید تاریخ تولد/نام پدرِ
  // از قبل تأییدشده را دوباره قابل‌ویرایش ببیند)
  const birthDateLocked = profile?.birthDateLocked ?? false
  const fatherNameLocked = profile?.fatherNameLocked ?? false

  const provinceOptions = withCurrent(IRAN_PROVINCES, profile?.province)
  const cityOptions = withCurrent(citiesOfProvince(province), profile?.province === province ? profile?.city : null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    // فرم تازه: استان و شهر الزامی است (در `isProfileComplete` نیست تا اعضای قدیمی ناقص نشوند)
    if (!province || !city) {
      toast.error(t('shares.completeProfile.provinceCityRequired'))
      return
    }
    setSaving(true)
    try {
      const res = await fetch('/api/personnel/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fatherName,
          birthDate: birthDate || null,
          idIssuePlace,
          workPlace,
          idBookletNumber,
          phone: phone || null,
          emergencyPhone,
          address,
          province,
          city,
          postalCode,
          idBookletImageUrl: idBookletImageUrl || null,
          nationalCardImageUrl: nationalCardImageUrl || null,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) throw new Error(data.error || 'خطا در ذخیره اطلاعات')

      if (data.data.profileComplete) {
        // جریان واحد: پروفایل کامل و احرازشده ⇒ بازگشت به سهام من برای خرید و تأیید نهایی
        if (profile?.identityStatus === 'VERIFIED') {
          toast.success(t('shares.completeProfile.readyToBuy'))
          router.push('/dashboard/my-shares')
        } else {
          toast.success('اطلاعات شما تکمیل شد — برای ادامه احراز هویت را انجام دهید')
          loadProfile()
        }
      } else {
        toast.success('اطلاعات ذخیره شد')
        toast.info(`فیلدهای باقی‌مانده: ${data.data.missingFields.join('، ')}`)
      }
    } catch (error: any) {
      toast.error(error.message || 'خطا در ذخیره اطلاعات')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Container>
      <Toolbar>
        <ToolbarHeading>
          <ToolbarTitle>تکمیل اطلاعات عضویت تعاونی</ToolbarTitle>
        </ToolbarHeading>
        <ToolbarActions>
          <Button variant="outline" size="sm" asChild data-testid="complete-profile-back">
            <Link href="/dashboard/my-shares">
              <KeenIcon icon="arrow-right" />
              {t('shares.completeProfile.back')}
            </Link>
          </Button>
        </ToolbarActions>
      </Toolbar>

      <Container className="max-w-3xl">
        {loading ? (
          <div className="grid gap-5">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-64 w-full rounded-xl" />
          </div>
        ) : !profile ? (
          <Alert variant="destructive">
            <AlertDescription>اطلاعات پرسنلی شما یافت نشد — با مدیریت تماس بگیرید</AlertDescription>
          </Alert>
        ) : (
          <>
            {/* «اطلاعات ناقص است» همین صفحه است — بنرش اینجا تکرار نمی‌شود */}
            {profile.identityProblems.some((p) => p.code !== 'PROFILE_FIELDS_MISSING') && (
              <div className="mb-5">
                <IdentityProblemsBanner problems={profile.identityProblems.filter((p) => p.code !== 'PROFILE_FIELDS_MISSING')} />
              </div>
            )}

            <Alert variant="info" className="mb-5">
              <AlertDescription>
                طبق فرم درخواست عضویت در تعاونی، برای فعال‌شدن امکان خرید سهم باید این اطلاعات تکمیل شود.
                فیلدهایی که از قبل در سامانه ثبت شده‌اند از قبل پر شده‌اند.
              </AlertDescription>
            </Alert>

            <IdentityVerificationCard
              identityStatus={profile.identityStatus}
              identityVerifiedAt={profile.identityVerifiedAt}
              nationalCode={profile.nationalCode}
              birthDate={birthDate}
              mobile={profile.mobile}
              nationalCodeLocked={profile.nationalCodeLocked}
              sabtAhvalLocked={profile.identityProblems.some((p) => p.code === 'SABT_AHVAL_LOCKED')}
              onVerified={loadProfile}
            />

            <form onSubmit={handleSubmit} className="space-y-6 mt-6">
              <Card>
                <CardHeader>
                  <CardTitle>مشخصات درخواست‌کننده</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>نام</Label>
                      <Input value={profile.firstName} disabled />
                    </div>
                    <div className="space-y-1.5">
                      <Label>نام خانوادگی</Label>
                      <Input value={profile.lastName} disabled />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>کد ملی</Label>
                      <Input value={profile.nationalCode ?? ''} disabled dir="ltr" className="text-left" />
                    </div>
                    <div className="space-y-1.5">
                      <Label>تلفن همراه</Label>
                      <div className="flex items-center gap-2">
                        <Input value={profile.mobile ?? ''} disabled dir="ltr" className="text-left" />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setShowMobileChange(true)}
                          data-testid="open-mobile-change"
                        >
                          {t('identity.mobileChange.button')}
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="fatherName" variant="primary">نام پدر</Label>
                      <Input
                        id="fatherName"
                        value={fatherName}
                        onChange={(e) => setFatherName(e.target.value)}
                        disabled={fatherNameLocked}
                        data-testid="complete-profile-father-name"
                      />
                      {fatherNameLocked && (
                        <p className="text-xs text-muted-foreground" data-testid="father-name-locked-note">
                          {t('shares.completeProfile.fatherNameLocked')}
                        </p>
                      )}
                    </div>
                    <div className="space-y-1.5" data-testid="complete-profile-birth-date">
                      <Label variant="primary">تاریخ تولد</Label>
                      <JalaliDatePicker value={birthDate} onChange={setBirthDate} disabled={birthDateLocked} />
                      {birthDateLocked && (
                        <p className="text-xs text-muted-foreground">{t('identity.editWarning.title')}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="idBookletNumber" variant="primary">شماره شناسنامه</Label>
                      <Input id="idBookletNumber" value={idBookletNumber} onChange={(e) => setIdBookletNumber(e.target.value)} dir="ltr" className="text-left" />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="idIssuePlace" variant="primary">{t('shares.completeProfile.idIssuePlace')}</Label>
                      <Input id="idIssuePlace" value={idIssuePlace} onChange={(e) => setIdIssuePlace(e.target.value)} data-testid="complete-profile-id-issue-place" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="workPlace" variant="primary">{t('shares.completeProfile.workPlace')}</Label>
                      <Input id="workPlace" value={workPlace} onChange={(e) => setWorkPlace(e.target.value)} data-testid="complete-profile-work-place" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="phone" variant="primary">تلفن ثابت (اختیاری)</Label>
                      <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} dir="ltr" className="text-left" />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="emergencyPhone" variant="primary">تلفن ضروری</Label>
                      <Input id="emergencyPhone" value={emergencyPhone} onChange={(e) => setEmergencyPhone(e.target.value)} dir="ltr" className="text-left" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label variant="primary">{t('shares.completeProfile.province')}</Label>
                      <Select
                        value={province}
                        onValueChange={(v) => {
                          setProvince(v)
                          setCity('')
                        }}
                      >
                        <SelectTrigger data-testid="complete-profile-province">
                          <SelectValue placeholder={t('shares.completeProfile.selectProvince')} />
                        </SelectTrigger>
                        <SelectContent>
                          {provinceOptions.map((p) => (
                            <SelectItem key={p} value={p}>{p}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label variant="primary">{t('shares.completeProfile.city')}</Label>
                      <Select value={city} onValueChange={setCity} disabled={!province}>
                        <SelectTrigger data-testid="complete-profile-city">
                          <SelectValue placeholder={province ? t('shares.completeProfile.selectCity') : t('shares.completeProfile.selectProvinceFirst')} />
                        </SelectTrigger>
                        <SelectContent>
                          {cityOptions.map((c) => (
                            <SelectItem key={c} value={c}>{c}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="address" variant="primary">{t('shares.completeProfile.address')}</Label>
                    <Input
                      id="address"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder={t('shares.completeProfile.addressPlaceholder')}
                      data-testid="complete-profile-address"
                    />
                  </div>

                  <div className="space-y-1.5 max-w-56">
                    <Label htmlFor="postalCode" variant="primary">کد پستی</Label>
                    <Input id="postalCode" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} dir="ltr" className="text-left" maxLength={10} />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>مدارک</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label variant="primary">تصویر شناسنامه</Label>
                    <FileUpload
                      bucket="personnel"
                      folder="membership-docs"
                      accept="image/*,application/pdf"
                      maxSize={10}
                      value={idBookletImageUrl}
                      autoUpload
                      onUploadComplete={(url) => setIdBookletImageUrl(url)}
                      label="آپلود تصویر شناسنامه"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label variant="primary">تصویر کارت ملی</Label>
                    <FileUpload
                      bucket="personnel"
                      folder="membership-docs"
                      accept="image/*,application/pdf"
                      maxSize={10}
                      value={nationalCardImageUrl}
                      autoUpload
                      onUploadComplete={(url) => setNationalCardImageUrl(url)}
                      label="آپلود تصویر کارت ملی"
                    />
                  </div>
                </CardContent>
              </Card>

              <div className="flex justify-end">
                <Button type="submit" variant="primary" disabled={saving}>
                  {saving ? <KeenIcon icon="loading" className="animate-spin" /> : null}
                  ذخیره اطلاعات
                </Button>
              </div>
            </form>
          </>
        )}
      </Container>

      {showMobileChange && <MobileChangeDialog onClose={() => setShowMobileChange(false)} />}
    </Container>
  )
}
