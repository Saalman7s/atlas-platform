'use client'

import { FormEvent, useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Button, Card, CardContent } from '@atlas/ui'
import { ChevronLeft, Loader2, Plus, RefreshCw, ShieldCheck } from 'lucide-react'
import { formatToman, itekafFeeToman } from '@/bonyad/lib/itekaf/pricing'

type Applicant = {
  id: string
  status: string
  reviewNote: string | null
  createdAt: string
  answers: { emergencyContact?: string; healthNotes?: string; firstParticipation?: boolean }
  payments: { status: string; amountRial: number; refNumber: string | null }[]
  user: { id: string; name: string | null; phone: string | null; registrationApplication: { clubs: string[]; status: string; membershipKind: string; createdAt: string } | null }
}
type Registration = {
  id: string
  status: string
  clubs: string[]
  membershipKind: string
  wantsItekaf: boolean
  createdAt: string
  user: { id: string; name: string | null; phone: string | null }
}
type Program = {
  id: string
  title: string
  slug: string
  status: string
  startsAt: string
  endsAt: string
  registrationOpensAt: string
  registrationClosesAt: string
  capacity: number | null
  feeAmountRial: number
  applications: Applicant[]
}
type ApiError = { error?: string }

type ProgramForm = {
  title: string
  slug: string
  location: string
  description: string
  startsAt: string
  endsAt: string
  registrationOpensAt: string
  registrationClosesAt: string
  capacity: string
  feeAmountToman: string
  status: 'DRAFT' | 'OPEN' | 'CLOSED'
}

const initialForm: ProgramForm = {
  title: 'اعتکاف معنوی راه رشد', slug: 'rah-e-roshd-mashhad', location: 'مشهد، مسجد امام حسن مجتبی علیه‌السلام', description: 'سه روز فاصله گرفتن از دغدغه‌های روزمره برای مکث، خودشناسی، تقویت رابطه با خدا، ساختن رفاقت‌های تازه و قدم برداشتن در مسیر رشد؛ همراه با مربیان و تجربه‌های تربیتی. ویژهٔ اعضای تأییدشدهٔ مؤسسه تربیتی حرکت، ادبستان جوانه‌ها و بسیج خواهران مسجد امام حسن مجتبی علیه‌السلام. برای اطلاع و پیش‌ثبت‌نام اولیه: @TheMeysam110', startsAt: '', endsAt: '',
  registrationOpensAt: '', registrationClosesAt: '', capacity: '', feeAmountToman: '', status: 'DRAFT',
}
const statusLabel: Record<string, string> = { DRAFT: 'پیش‌نویس', OPEN: 'ثبت‌نام باز', CLOSED: 'بسته', PENDING: 'در انتظار بررسی', APPROVED: 'پذیرفته‌شده', WAITLISTED: 'فهرست انتظار', REJECTED: 'ردشده', CANCELLED: 'لغوشده' }
const clubLabels: Record<string, string> = { harakat: 'مؤسسهٔ تربیتی حرکت', javanaha: 'ادبستان جوانه‌ها', basij_sisters: 'بسیج خواهران' }
const date = (value: string) => new Date(value).toLocaleDateString('fa-IR', { dateStyle: 'medium' })
const toIso = (value: string) => new Date(value).toISOString()

export default function ItekafManagementPage() {
  const [programs, setPrograms] = useState<Program[]>([])
  const [registrations, setRegistrations] = useState<Registration[]>([])
  const [form, setForm] = useState<ProgramForm>(initialForm)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [denied, setDenied] = useState(false)

  const fetchPrograms = useCallback(async () => {
    const response = await fetch('/api/itekaf/manage', { cache: 'no-store' })
    const body = await response.json() as ApiError & { programs?: Program[]; registrations?: Registration[] }
    if (!response.ok) throw new Error(body.error || 'دریافت برنامه‌ها ممکن نشد.')
    return { programs: body.programs ?? [], registrations: body.registrations ?? [] }
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await fetchPrograms()
      setPrograms(data.programs)
      setRegistrations(data.registrations)
      setError('')
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : 'ارتباط با سامانه برقرار نشد.'
      if (message.includes('دسترسی')) setDenied(true)
      setError(message)
    } finally {
      setLoading(false)
    }
  }, [fetchPrograms])

  useEffect(() => {
    let active = true
    void fetchPrograms().then((data) => {
      if (active) {
        setPrograms(data.programs)
        setRegistrations(data.registrations)
        setError('')
      }
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : 'ارتباط با سامانه برقرار نشد.')
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [fetchPrograms])

  const createProgram = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const response = await fetch('/api/itekaf/manage', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          capacity: form.capacity.trim() ? Number(form.capacity) : null,
          feeAmountToman: Number(form.feeAmountToman || 0),
          startsAt: toIso(form.startsAt), endsAt: toIso(form.endsAt),
          registrationOpensAt: toIso(form.registrationOpensAt), registrationClosesAt: toIso(form.registrationClosesAt),
        }),
      })
      const body = await response.json() as ApiError
      if (!response.ok) throw new Error(body.error || 'ساخت برنامه انجام نشد.')
      setNotice('برنامه ساخته شد.')
      setForm(initialForm)
      setShowForm(false)
      await load()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'ساخت برنامه انجام نشد.')
    } finally {
      setSaving(false)
    }
  }

  const review = async (applicationId: string, status: 'APPROVED' | 'WAITLISTED' | 'REJECTED') => {
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const response = await fetch(`/api/itekaf/manage/${applicationId}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }),
      })
      const body = await response.json() as ApiError
      if (!response.ok) throw new Error(body.error || 'بررسی درخواست انجام نشد.')
      setNotice('وضعیت درخواست به‌روزرسانی شد.')
      await load()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'بررسی درخواست انجام نشد.')
    } finally {
      setSaving(false)
    }
  }

  const updateForm = (key: keyof ProgramForm, value: string) => setForm((current) => ({ ...current, [key]: value }))
  const fieldClass = 'w-full rounded-md border bg-background px-3 py-2 text-sm'

  if (denied) return (
    <div className="mx-auto max-w-xl p-4 md:p-8" dir="rtl">
      <Card><CardContent className="space-y-4 p-6 text-center">
        <h1 className="text-lg font-black">دسترسی ندارید</h1>
        <p className="text-sm leading-7 text-muted-foreground">این پنل فقط برای راهبر اپ و مدیران مجموعه نمایش داده می‌شود.</p>
        <Link href="/dashboard" className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm text-primary-foreground">بازگشت به داشبورد</Link>
      </CardContent></Card>
    </div>
  )

  return (
    <div className="mx-auto max-w-4xl space-y-5 p-4 md:p-6" dir="rtl">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/dashboard/itekaf" aria-label="بازگشت به اعتکاف" className="text-muted-foreground"><ChevronLeft className="h-5 w-5" /></Link>
          <div><h1 className="text-xl font-black">پنل راهبر اعتکاف</h1><p className="text-sm text-muted-foreground">ثبت‌نام اولیه (سطح ۲)، ثبت‌نام اعتکاف و وضعیت پرداخت</p></div>
        </div>
        <div className="flex flex-wrap gap-2"><Link href="/dashboard/registration/review" className="inline-flex h-9 items-center rounded-md border px-3 text-sm">بررسی ثبت‌نام اولیه</Link><Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}><RefreshCw className="ml-1 h-4 w-4" />تازه‌سازی</Button><Button size="sm" onClick={() => setShowForm((value) => !value)}><Plus className="ml-1 h-4 w-4" />برنامهٔ جدید</Button></div>
      </header>

      {notice && <p role="status" className="rounded-lg bg-emerald-500/10 p-3 text-sm text-emerald-700">{notice}</p>}
      {error && <div role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</div>}

      <Card><CardContent className="space-y-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold">اعضای ثبت‌نام‌شده و وضعیت‌ها</h2>
          <p className="text-xs text-muted-foreground">این پنل فقط برای راهبر اپ و مدیران مجموعه نمایش داده می‌شود.</p>
        </div>
        <div className="grid gap-2 text-sm sm:grid-cols-3">
          <p className="rounded-lg bg-muted/50 p-3">ثبت‌نام اولیه (سطح ۲): <b>{registrations.length}</b> نفر</p>
          <p className="rounded-lg bg-muted/50 p-3">تأییدشدهٔ سطح ۲: <b>{registrations.filter((item) => item.status === 'APPROVED').length}</b> نفر</p>
          <p className="rounded-lg bg-muted/50 p-3">ثبت‌نام اعتکاف: <b>{programs.reduce((total, program) => total + program.applications.filter((application) => application.status !== 'CANCELLED').length, 0)}</b> نفر</p>
        </div>
        {registrations.length === 0 ? <p className="text-sm text-muted-foreground">هنوز کسی ثبت‌نام اولیه نکرده است.</p> : (
          <div className="space-y-2">
            {registrations.map((item) => (
              <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
                <div>
                  <p className="font-medium">{item.user.name || 'بدون نام'} <span className="text-xs text-muted-foreground" dir="ltr">{item.user.phone || ''}</span></p>
                  <p className="text-xs text-muted-foreground">باشگاه: {item.clubs.map((club) => clubLabels[club] || club).join('، ') || 'خارج از باشگاه'} · {date(item.createdAt)}</p>
                </div>
                <span className="rounded-full bg-muted px-2.5 py-1 text-xs">{statusLabel[item.status] ?? item.status}</span>
              </div>
            ))}
          </div>
        )}
      </CardContent></Card>

      {showForm && <Card><CardContent className="p-5"><form className="space-y-4" onSubmit={createProgram}>
        <h2 className="font-bold">ساخت برنامهٔ اعتکاف</h2>
        <p className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm leading-6">مشخصات معرفی‌شده برای «راه رشد» از قبل درج شده است. پیش‌نویس تا وارد کردن تاریخ برنامه، مهلت ثبت‌نام، ظرفیت و هزینه (در صورت وجود) قابل انتشار نیست؛ این مقادیر را با برگزارکننده نهایی کنید.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-sm"><span>عنوان برنامه</span><input required minLength={3} maxLength={120} className={fieldClass} value={form.title} onChange={(event) => updateForm('title', event.target.value)} /></label>
          <label className="space-y-1 text-sm"><span>شناسهٔ کوتاه انگلیسی</span><input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={80} className={fieldClass} placeholder="ramadan-1448" value={form.slug} onChange={(event) => updateForm('slug', event.target.value.toLowerCase())} /></label>
          <label className="space-y-1 text-sm"><span>محل برگزاری</span><input maxLength={200} className={fieldClass} value={form.location} onChange={(event) => updateForm('location', event.target.value)} /></label>
          <label className="space-y-1 text-sm"><span>ظرفیت (خالی = بدون محدودیت)</span><input type="number" min="1" max="5000" className={fieldClass} value={form.capacity} onChange={(event) => updateForm('capacity', event.target.value)} /></label>
          <label className="space-y-1 text-sm"><span>هزینهٔ ثبت‌نام (تومان؛ صفر = رایگان)</span><input type="number" min="0" max="100000000" step="1" className={fieldClass} value={form.feeAmountToman} onChange={(event) => updateForm('feeAmountToman', event.target.value)} /></label>
          <label className="space-y-1 text-sm"><span>شروع برنامه</span><input required type="datetime-local" className={fieldClass} value={form.startsAt} onChange={(event) => updateForm('startsAt', event.target.value)} /></label>
          <label className="space-y-1 text-sm"><span>پایان برنامه</span><input required type="datetime-local" className={fieldClass} value={form.endsAt} onChange={(event) => updateForm('endsAt', event.target.value)} /></label>
          <label className="space-y-1 text-sm"><span>شروع ثبت‌نام</span><input required type="datetime-local" className={fieldClass} value={form.registrationOpensAt} onChange={(event) => updateForm('registrationOpensAt', event.target.value)} /></label>
          <label className="space-y-1 text-sm"><span>پایان ثبت‌نام</span><input required type="datetime-local" className={fieldClass} value={form.registrationClosesAt} onChange={(event) => updateForm('registrationClosesAt', event.target.value)} /></label>
          <label className="space-y-1 text-sm sm:col-span-2"><span>توضیحات</span><textarea maxLength={3000} rows={3} className={fieldClass} value={form.description} onChange={(event) => updateForm('description', event.target.value)} /></label>
          <label className="space-y-1 text-sm"><span>وضعیت</span><select className={fieldClass} value={form.status} onChange={(event) => updateForm('status', event.target.value as ProgramForm['status'])}><option value="DRAFT">پیش‌نویس</option><option value="OPEN">باز برای ثبت‌نام</option><option value="CLOSED">بسته</option></select></label>
        </div>
        <div className="flex gap-2"><Button type="submit" disabled={saving}>{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="ml-1 h-4 w-4" />}ذخیرهٔ برنامه</Button><Button type="button" variant="outline" onClick={() => setShowForm(false)}>انصراف</Button></div>
      </form></CardContent></Card>}

      {loading ? <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div> : programs.length === 0 ? <Card><CardContent className="p-8 text-center text-muted-foreground">هنوز برنامه‌ای نساخته‌اید.</CardContent></Card> : programs.map((program) => (
        <Card key={program.id}><CardContent className="space-y-4 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-bold">{program.title}</h2><p className="text-sm text-muted-foreground">{date(program.startsAt)} تا {date(program.endsAt)} · ظرفیت {program.capacity ?? 'نامحدود'} · هزینه: حرکت ۱٬۰۰۰٬۰۰۰ تومان / سایر ۱٬۵۰۰٬۰۰۰ تومان</p></div><span className="rounded-full bg-muted px-2.5 py-1 text-xs">{statusLabel[program.status] ?? program.status}</span></div>
          <div className="flex items-center gap-2 text-sm"><ShieldCheck className="h-4 w-4 text-primary" />ثبت‌نام اعتکاف (ثبت‌نام ثانویه): {program.applications.filter((application) => ['PENDING', 'APPROVED', 'WAITLISTED'].includes(application.status)).length} درخواست فعال از {program.applications.length}</div>
          {program.applications.length === 0 ? <p className="text-sm text-muted-foreground">هنوز درخواستی ثبت نشده است.</p> : <div className="space-y-3">{program.applications.map((application) => (
            <div key={application.id} className="space-y-2 rounded-lg border p-3">
              <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-medium">{application.user.name || 'بدون نام'}</p><p className="text-xs text-muted-foreground">{statusLabel[application.status] ?? application.status} · {date(application.createdAt)}</p></div>{application.status !== 'CANCELLED' && <span className="text-xs text-muted-foreground">{application.answers.firstParticipation ? 'اولین حضور' : 'سابقهٔ حضور دارد'}</span>}</div>
              {application.status !== 'CANCELLED' && <p className="text-xs text-muted-foreground">باشگاه‌های تأییدشده: {application.user.registrationApplication?.status === 'APPROVED' ? application.user.registrationApplication.clubs.map((club) => clubLabels[club] || club).join('، ') || 'خارج از باشگاه حرکت' : 'وضعیت عضویت احراز نشده'}</p>}
              {application.user.registrationApplication && <p className="text-xs text-muted-foreground">ثبت‌نام اولیه: {date(application.user.registrationApplication.createdAt)} · هزینه: {formatToman(itekafFeeToman(application.user.registrationApplication.clubs))}</p>}
              {application.status !== 'CANCELLED' && <>
                {application.answers.emergencyContact && <p className="text-sm">تماس اضطراری: <span dir="ltr">{application.answers.emergencyContact}</span></p>}
                {application.answers.healthNotes && <p className="text-sm">نکتهٔ سلامت: {application.answers.healthNotes}</p>}
                {application.payments[0] && <p className="text-sm">وضعیت پرداخت: {statusLabel[application.payments[0].status] ?? application.payments[0].status}{application.payments[0].refNumber ? ` · کد پیگیری ${application.payments[0].refNumber}` : ''}</p>}
                {application.reviewNote && <p className="text-sm text-muted-foreground">یادداشت بررسی: {application.reviewNote}</p>}
                <div className="flex flex-wrap gap-2"><Button size="sm" disabled={saving} onClick={() => void review(application.id, 'APPROVED')}>پذیرش</Button><Button size="sm" variant="outline" disabled={saving} onClick={() => void review(application.id, 'WAITLISTED')}>فهرست انتظار</Button><Button size="sm" variant="destructive" disabled={saving} onClick={() => void review(application.id, 'REJECTED')}>رد درخواست</Button></div>
              </>}
            </div>
          ))}</div>}
        </CardContent></Card>
      ))}
    </div>
  )
}
