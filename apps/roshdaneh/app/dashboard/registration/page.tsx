'use client'

import Link from 'next/link'
import { FormEvent, useEffect, useState } from 'react'
import { Alert, AlertDescription, Button, Card, CardContent, CardHeader, CardTitle, JalaliDatePicker } from '@atlas/ui'

type Organization = { id: string; name: string }
type Application = {
  id: string; organizationId: string; nationalCode: string | null; birthDate: string | null; gender: string | null
  membershipKind: string; clubs: string[]; membershipReason: string; wantsSpecialAccess: boolean; wantsItekaf: boolean
  status: 'PENDING' | 'APPROVED' | 'REJECTED'; reviewNote: string | null; reviewedAt?: string | null; reviewerName?: string | null; organization?: { name: string }
}

const labels: Record<string, string> = { PENDING: 'در انتظار بررسی', APPROVED: 'تأیید شده', REJECTED: 'نیازمند اصلاح' }

export default function RegistrationPage() {
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [preferredOrganizationId, setPreferredOrganizationId] = useState('')
  const [application, setApplication] = useState<Application | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [wantsItekaf, setWantsItekaf] = useState(false)
  const [birthDate, setBirthDate] = useState(application?.birthDate?.slice(0, 10) || '')

  useEffect(() => {
    fetch('/api/registration').then(async (response) => {
      const body = await response.json()
      if (!response.ok) throw new Error(body.error || 'بارگذاری اطلاعات انجام نشد.')
      setOrganizations(body.organizations)
      setApplication(body.application)
      const itekafIntent = new URLSearchParams(window.location.search).get('intent') === 'itekaf'
      setPreferredOrganizationId(body.organizations.find((organization: Organization) => organization.name.includes('حرکت'))?.id || '')
      setWantsItekaf(Boolean(body.application?.wantsItekaf || itekafIntent))
      if (body.application?.birthDate) setBirthDate(body.application.birthDate.slice(0, 10))
    }).catch((cause) => setError(cause instanceof Error ? cause.message : 'بارگذاری اطلاعات انجام نشد.')).finally(() => setLoading(false))
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setSuccess(''); setSaving(true)
    const form = new FormData(event.currentTarget)
    const file = form.get('identityDocument')
    if (file instanceof File && file.size > 5 * 1024 * 1024) { setSaving(false); return setError('حجم تصویر مدرک نباید بیشتر از ۵ مگابایت باشد.') }
    if (!form.get('nationalCode')?.toString().trim()) { setSaving(false); return setError('کد ملی الزامی است.') }
    if (!birthDate) { setSaving(false); return setError('تاریخ تولد الزامی است.') }
    const response = await fetch('/api/registration', { method: 'POST', body: form })
    const body = await response.json().catch(() => ({}))
    setSaving(false)
    if (!response.ok) return setError(body.error || 'ثبت درخواست انجام نشد.')
    setApplication({ ...body.application, ...Object.fromEntries(form.entries()), clubs: form.getAll('clubs') } as Application)
    setSuccess('درخواست تکمیلی شما ثبت شد و برای بررسی ارسال شد.')
  }

  const canEdit = !application || application.status === 'REJECTED'
  if (loading) return <p className="p-6 text-sm text-muted-foreground">در حال بارگذاری…</p>

  return <div className="mx-auto max-w-3xl space-y-5 p-4 sm:p-6">
    <header><h1 className="text-2xl font-semibold">احراز هویت سطح ۲ و ثبت‌نام اولیه</h1><p className="mt-2 text-sm leading-7 text-muted-foreground">برای ورود به فرم ثبت‌نام اعتکاف، ابتدا این مرحله را کامل کنید. پس از بررسی مدرک هویتی و تأیید راهبر، فرم ثبت‌نام اعتکاف برای شما باز می‌شود. هزینهٔ اعتکاف برای اعضای باشگاه حرکت ۱٬۰۰۰٬۰۰۰ تومان و برای افراد خارج از باشگاه حرکت ۱٬۵۰۰٬۰۰۰ تومان است.</p></header>
    {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
    {success && <Alert><AlertDescription>{success}</AlertDescription></Alert>}
    {application && <Card><CardHeader><CardTitle className="flex items-center justify-between text-base"><span>وضعیت درخواست</span><span className="rounded-full bg-muted px-3 py-1 text-sm">{labels[application.status]}</span></CardTitle></CardHeader><CardContent className="space-y-3 text-sm leading-7">
      {application.reviewNote && <p>یادداشت بررسی: {application.reviewNote}</p>}
      {application.reviewerName && <p>بررسی‌شده توسط {application.reviewerName}{application.reviewedAt ? ` در ${new Date(application.reviewedAt).toLocaleDateString('fa-IR')}` : ''}</p>}
      {application.status === 'APPROVED' && <p>جایگاه ثبت‌شده: {{ TRAINEE: 'متربی', PARENT: 'والدین', ARKAN: 'ارکان', BASIJ: 'بسیج', PRAYER: 'نمازگزار', PERSONAL: 'کاربر شخصی' }[application.membershipKind] || application.membershipKind}{application.organization?.name ? ` · ${application.organization.name}` : ''}</p>}
      {application.status === 'APPROVED' && <p>عضویت شما تأیید شده است. {application.wantsItekaf && <Link className="text-primary underline" href="/dashboard/itekaf">مشاهدهٔ بخش اعتکاف</Link>}</p>}
      {application.status === 'PENDING' && <p>پس از بررسی مدیر مجموعه، نتیجه در همین صفحه نمایش داده می‌شود.</p>}
    </CardContent></Card>}
    {canEdit && <Card><CardHeader><CardTitle className="text-base">مشخصات و نوع درخواست</CardTitle></CardHeader><CardContent>
      <form onSubmit={submit} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm">مجموعهٔ مورد درخواست<select name="organizationId" required defaultValue={application?.organizationId || preferredOrganizationId} className="h-10 w-full rounded-md border bg-background px-3"><option value="" disabled>انتخاب کنید</option>{organizations.map((org) => <option key={org.id} value={org.id}>{org.name}</option>)}</select></label>
          <label className="space-y-1.5 text-sm">کد ملی<input name="nationalCode" inputMode="numeric" maxLength={10} required defaultValue={application?.nationalCode || ''} className="h-10 w-full rounded-md border bg-background px-3" /></label>
          <label className="space-y-1.5 text-sm">تاریخ تولد<JalaliDatePicker value={birthDate} onChange={setBirthDate} placeholder="انتخاب تاریخ تولد" /><input type="hidden" name="birthDate" value={birthDate} /></label>
          <label className="space-y-1.5 text-sm">جنسیت<select name="gender" required defaultValue={application?.gender === 'PREFER_NOT_TO_SAY' ? 'MAN' : (application?.gender || 'MAN')} className="h-10 w-full rounded-md border bg-background px-3"><option value="MAN">آقا</option><option value="WOMAN">خانم</option></select></label>
          <label className="space-y-1.5 text-sm">جایگاه شما در بنیاد<select name="membershipKind" defaultValue={application?.membershipKind || 'PERSONAL'} className="h-10 w-full rounded-md border bg-background px-3"><option value="TRAINEE">متربی</option><option value="PARENT">والدین</option><option value="ARKAN">ارکان</option><option value="BASIJ">بسیج</option><option value="PRAYER">نمازگزار</option><option value="PERSONAL">کاربر شخصی</option></select></label>
        </div>
        <label className="block space-y-1.5 text-sm">دلیل درخواست و توضیح ارتباط شما<textarea name="membershipReason" minLength={15} maxLength={1000} rows={4} required defaultValue={application?.membershipReason || ''} className="w-full rounded-md border bg-background p-3" placeholder="کوتاه توضیح دهید چرا درخواست عضویت دارید." /></label>
        <fieldset className="space-y-3 rounded-lg border p-4"><legend className="px-1 text-sm font-medium">باشگاه‌های مرتبط</legend>
          <p className="text-xs leading-6 text-muted-foreground">اعضای باشگاه حرکت هزینهٔ کمتر (۱٬۰۰۰٬۰۰۰ تومان) و افراد خارج از باشگاه حرکت هزینهٔ کامل (۱٬۵۰۰٬۰۰۰ تومان) می‌پردازند. انتخاب باشگاه اختیاری است؛ درخواست نهایی پس از تأیید سطح ۲ و انتشار برنامه فعال می‌شود.</p>
          {[['harakat', 'مؤسسه تربیتی حرکت'], ['javanaha', 'ادبستان جوانه‌ها'], ['basij_sisters', 'بسیج خواهران مسجد امام حسن علیه‌السلام']].map(([value, label]) => <label key={value} className="flex items-start gap-3 text-sm"><input type="checkbox" name="clubs" value={value} defaultChecked={application?.clubs?.includes(value)} className="mt-1" /><span>{label}</span></label>)}
        </fieldset>
        <fieldset className="space-y-3 rounded-lg border p-4"><legend className="px-1 text-sm font-medium">نیازهای شما</legend>
          <label className="flex items-start gap-3 text-sm"><input type="checkbox" name="wantsSpecialAccess" defaultChecked={application?.wantsSpecialAccess} className="mt-1" /><span>درخواست استفاده از امکانات ویژهٔ سامانه را دارم.</span></label>
          <label className="flex items-start gap-3 text-sm"><input type="checkbox" name="wantsItekaf" checked={wantsItekaf} onChange={(event) => setWantsItekaf(event.target.checked)} className="mt-1" /><span>پیش‌ثبت‌نام اعتکاف معنوی «راه رشد» و دریافت اطلاعات برنامه</span></label>
        </fieldset>
        <label className="block space-y-1.5 text-sm">تصویر کارت ملی یا شناسنامه<input name="identityDocument" type="file" accept="image/jpeg,image/png,image/webp" required className="block w-full rounded-md border bg-background p-3 file:me-3 file:rounded file:border-0 file:bg-muted file:px-3 file:py-1" /><span className="block text-xs text-muted-foreground">JPEG، PNG یا WebP؛ حداکثر ۵ مگابایت. فقط مدیران مجموعه می‌توانند آن را دریافت کنند.</span></label>
        <label className="flex items-start gap-3 text-sm leading-6"><input type="checkbox" name="consent" required className="mt-1" /><span>درستی اطلاعات را تأیید می‌کنم و با بررسی درخواست توسط بنیاد موافقم.</span></label>
        <Button type="submit" variant="primary" disabled={saving}>{saving ? 'در حال ثبت...' : application ? 'اصلاح و ارسال دوباره' : 'ارسال برای بررسی'}</Button>
      </form>
    </CardContent></Card>}
  </div>
}
