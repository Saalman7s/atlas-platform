'use client'

import { FormEvent, useEffect, useState } from 'react'
import { Alert, AlertDescription, Button, Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'

type Application = { id: string; status: string; reviewNote: string | null; createdAt: string; answers: Record<string, unknown>; user: { id: string; name: string; phone: string | null } }
type Program = { id: string; title: string; slug: string; status: string; startsAt: string; endsAt: string; registrationOpensAt: string; registrationClosesAt: string; capacity: number | null; applications: Application[] }
const label: Record<string, string> = { PENDING: 'در انتظار بررسی', APPROVED: 'پذیرفته شده', WAITLISTED: 'فهرست انتظار', REJECTED: 'رد شده', CANCELLED: 'لغو شده' }
const iso = (value: FormDataEntryValue | null) => value ? new Date(String(value)).toISOString() : ''

export default function ItekafManager() {
  const [programs, setPrograms] = useState<Program[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function refresh() {
    const response = await fetch('/api/itekaf/manage')
    const body = await response.json()
    if (!response.ok) throw new Error(body.error || 'بارگذاری پنل انجام نشد.')
    setPrograms(body.programs)
  }
  useEffect(() => {
    let active = true
    fetch('/api/itekaf/manage').then(async (response) => {
      const body = await response.json()
      if (!response.ok) throw new Error(body.error || 'بارگذاری پنل انجام نشد.')
      if (active) setPrograms(body.programs)
    }).catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'خطا در دریافت اطلاعات') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  async function createProgram(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(''); setSuccess('')
    const data = new FormData(event.currentTarget)
    const capacityValue = String(data.get('capacity') || '').trim()
    const response = await fetch('/api/itekaf/manage', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({
      title: data.get('title'), slug: data.get('slug'), description: data.get('description'), location: data.get('location'),
      startsAt: iso(data.get('startsAt')), endsAt: iso(data.get('endsAt')), registrationOpensAt: iso(data.get('registrationOpensAt')),
      registrationClosesAt: iso(data.get('registrationClosesAt')), capacity: capacityValue ? Number(capacityValue) : null, status: data.get('status'),
    }) })
    const body = await response.json().catch(() => ({})); setSaving(false)
    if (!response.ok) return setError(body.error || 'ایجاد برنامه انجام نشد.')
    event.currentTarget.reset(); setSuccess('برنامهٔ اعتکاف ایجاد شد.'); await refresh()
  }

  async function review(applicationId: string, status: string) {
    const reviewNote = window.prompt('یادداشت برای متقاضی (اختیاری):') || ''
    const response = await fetch(`/api/itekaf/manage/${applicationId}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ status, reviewNote }) })
    const body = await response.json().catch(() => ({}))
    if (!response.ok) return setError(body.error || 'به‌روزرسانی درخواست انجام نشد.')
    setError(''); setSuccess('وضعیت درخواست به‌روزرسانی شد.'); await refresh()
  }

  if (loading) return <p className="p-6 text-sm text-muted-foreground">در حال بارگذاری پنل…</p>
  return <div className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6">
    <header><h1 className="text-2xl font-semibold">پنل ثبت‌نام اعتکاف</h1><p className="mt-2 text-sm leading-7 text-muted-foreground">برنامهٔ مجموعه را مدیریت کنید و درخواست‌ها را با رعایت ظرفیت بررسی کنید.</p></header>
    {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}{success && <Alert><AlertDescription>{success}</AlertDescription></Alert>}
    <Card><CardHeader><CardTitle className="text-base">تعریف برنامهٔ جدید</CardTitle></CardHeader><CardContent><form onSubmit={createProgram} className="grid gap-4 sm:grid-cols-2">
      <label className="space-y-1 text-sm">عنوان<input name="title" minLength={3} maxLength={120} required className="h-10 w-full rounded-md border bg-background px-3" /></label>
      <label className="space-y-1 text-sm">شناسهٔ کوتاه انگلیسی<input name="slug" pattern="[a-z0-9]+(-[a-z0-9]+)*" required className="h-10 w-full rounded-md border bg-background px-3" placeholder="ramadan-1406" /></label>
      <label className="space-y-1 text-sm">محل<input name="location" maxLength={200} className="h-10 w-full rounded-md border bg-background px-3" /></label>
      <label className="space-y-1 text-sm">ظرفیت (خالی = بدون محدودیت)<input name="capacity" type="number" min="1" max="5000" className="h-10 w-full rounded-md border bg-background px-3" /></label>
      <label className="space-y-1 text-sm">شروع ثبت‌نام<input name="registrationOpensAt" type="datetime-local" required className="h-10 w-full rounded-md border bg-background px-3" /></label>
      <label className="space-y-1 text-sm">پایان ثبت‌نام<input name="registrationClosesAt" type="datetime-local" required className="h-10 w-full rounded-md border bg-background px-3" /></label>
      <label className="space-y-1 text-sm">شروع برنامه<input name="startsAt" type="datetime-local" required className="h-10 w-full rounded-md border bg-background px-3" /></label>
      <label className="space-y-1 text-sm">پایان برنامه<input name="endsAt" type="datetime-local" required className="h-10 w-full rounded-md border bg-background px-3" /></label>
      <label className="space-y-1 text-sm">وضعیت<select name="status" className="h-10 w-full rounded-md border bg-background px-3"><option value="DRAFT">پیش‌نویس</option><option value="OPEN">باز برای ثبت‌نام</option><option value="CLOSED">بسته</option></select></label>
      <label className="space-y-1 text-sm sm:col-span-2">توضیحات<textarea name="description" maxLength={3000} rows={3} className="w-full rounded-md border bg-background p-3" /></label>
      <div className="sm:col-span-2"><Button variant="primary" disabled={saving}>{saving ? 'در حال ذخیره…' : 'ساخت برنامه'}</Button></div>
    </form></CardContent></Card>
      {programs.map((program) => <Card key={program.id}><CardHeader><CardTitle className="flex flex-wrap justify-between gap-2 text-base"><span>{program.title}</span><span className="text-sm font-normal text-muted-foreground">پذیرفته: {program.applications.filter((item) => item.status === 'APPROVED').length} از {program.capacity ?? '∞'} · در انتظار بررسی: {program.applications.filter((item) => item.status === 'PENDING').length} · صف انتظار: {program.applications.filter((item) => item.status === 'WAITLISTED').length}</span></CardTitle></CardHeader><CardContent className="space-y-3">
      {!program.applications.length && <p className="text-sm text-muted-foreground">هنوز درخواستی ثبت نشده است.</p>}
      {program.applications.map((application) => <div key={application.id} className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between"><div className="space-y-1 text-sm"><p className="font-medium">{application.user.name} · {application.user.phone || 'بدون شماره'}</p><p className="text-muted-foreground">{label[application.status] || application.status} · تماس ضروری: {String(application.answers.emergencyContact || 'ثبت نشده')} · پزشکی: {String(application.answers.healthNotes || 'ندارد')} · نخستین حضور: {application.answers.firstParticipation ? 'بله' : 'خیر'}</p>{application.reviewNote && <p>یادداشت: {application.reviewNote}</p>}</div>{application.status !== 'CANCELLED' && <div className="flex flex-wrap gap-2">{application.status !== 'APPROVED' && <Button size="sm" variant="primary" onClick={() => review(application.id, 'APPROVED')}>پذیرش</Button>}{application.status !== 'WAITLISTED' && <Button size="sm" variant="outline" onClick={() => review(application.id, 'WAITLISTED')}>فهرست انتظار</Button>}{application.status !== 'REJECTED' && <Button size="sm" variant="outline" onClick={() => review(application.id, 'REJECTED')}>رد</Button>}</div>}</div>)}
    </CardContent></Card>)}
  </div>
}
