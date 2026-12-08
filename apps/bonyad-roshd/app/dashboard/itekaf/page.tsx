'use client'

import { FormEvent, useEffect, useState } from 'react'
import Link from 'next/link'
import { Alert, AlertDescription, Button, Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'

type Program = {
  id: string; title: string; description: string | null; location: string | null; startsAt: string; endsAt: string
  registrationOpensAt: string; registrationClosesAt: string; capacity: number | null; status: 'OPEN' | 'CLOSED'
  registrationOpen: boolean
  registrationClosed: boolean
  organization: { name: string }; _count: { applications: number }
}
type Application = { programId: string; status: string; reviewNote: string | null }
const statusLabel: Record<string, string> = { PENDING: 'در انتظار بررسی', APPROVED: 'پذیرفته شده', WAITLISTED: 'فهرست انتظار', REJECTED: 'نیازمند پیگیری', CANCELLED: 'لغو شده' }
const formatDate = (value: string) => new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' }).format(new Date(value))

export default function ItekafPage() {
  const [programs, setPrograms] = useState<Program[]>([])
  const [applications, setApplications] = useState<Application[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [emergencyContact, setEmergencyContact] = useState('')
  const [healthNotes, setHealthNotes] = useState('')
  const [firstParticipation, setFirstParticipation] = useState(true)

  useEffect(() => {
    let active = true
    fetch('/api/itekaf/applications').then(async (response) => {
      const body = await response.json()
      if (!response.ok) throw new Error(body.error || 'دریافت برنامه‌های اعتکاف انجام نشد.')
      if (active) { setPrograms(body.programs); setApplications(body.applications) }
    }).catch((cause) => {
      if (active) setError(cause instanceof Error ? cause.message : 'خطا در دریافت اطلاعات')
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  async function apply(event: FormEvent<HTMLFormElement>, programId: string) {
    event.preventDefault(); setBusy(programId); setError(''); setSuccess('')
    const response = await fetch('/api/itekaf/applications', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ programId, answers: { emergencyContact, healthNotes, firstParticipation, commitments: new FormData(event.currentTarget).get('commitments') === 'on' } }),
    })
    const body = await response.json().catch(() => ({}))
    setBusy('')
    if (!response.ok) return setError(body.error || 'ثبت درخواست انجام نشد.')
    setApplications((items) => items.some((item) => item.programId === programId)
      ? items.map((item) => item.programId === programId ? { ...item, status: body.application.status, reviewNote: null } : item)
      : [...items, { programId, status: body.application.status, reviewNote: null }])
    setSuccess(body.application.status === 'WAITLISTED' ? 'ظرفیت تکمیل است؛ درخواست شما در فهرست انتظار قرار گرفت.' : 'درخواست شما برای بررسی ثبت شد.')
  }

  async function cancel(programId: string) {
    if (!window.confirm('درخواست ثبت‌نام شما لغو شود؟')) return
    const response = await fetch(`/api/itekaf/applications/${programId}`, { method: 'DELETE' })
    const body = await response.json().catch(() => ({}))
    if (!response.ok) return setError(body.error || 'لغو درخواست انجام نشد.')
    setApplications((items) => items.map((item) => item.programId === programId ? { ...item, status: 'CANCELLED', reviewNote: null } : item))
    setSuccess(body.promoted
      ? 'درخواست لغو شد و نفر بعدی فهرست انتظار برای بررسی دعوت شد.'
      : 'درخواست ثبت‌نام لغو شد؛ اگر مهلت باز باشد می‌توانید دوباره درخواست دهید.')
  }

  if (loading) return <p className="p-6 text-sm text-muted-foreground">در حال دریافت برنامه‌های اعتکاف…</p>
  return <div className="mx-auto max-w-4xl space-y-5 p-4 sm:p-6">
    <header><h1 className="text-2xl font-semibold">ثبت‌نام اعتکاف</h1><p className="mt-2 text-sm leading-7 text-muted-foreground">برنامهٔ مجموعه را ببینید، شرایط را بخوانید و درخواست خود را ثبت کنید. ظرفیت با ثبت درخواست‌های در انتظار نیز محاسبه می‌شود.</p></header>
    {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
    {success && <Alert><AlertDescription>{success}</AlertDescription></Alert>}
    {!programs.length && <Card><CardContent className="space-y-3 p-6 text-sm leading-7"><p>در حال حاضر برنامهٔ ثبت‌نام فعالی اعلام نشده است. همین صفحه را بعداً بررسی کنید.</p><p>برای ثبت‌نام در برنامه‌ها، ابتدا درخواست عضویت و علاقه‌مندی به اعتکاف باید تأیید شود.</p><Link className="text-primary underline" href="/dashboard/registration">مشاهدهٔ وضعیت درخواست عضویت</Link></CardContent></Card>}
    {programs.map((program) => {
      const application = applications.find((item) => item.programId === program.id)
      const open = program.registrationOpen
      let applicationPanel: React.ReactNode
      if (application && application.status !== 'CANCELLED') {
        applicationPanel = <div className="rounded-lg border p-4"><p>وضعیت درخواست: <strong>{statusLabel[application.status] || application.status}</strong></p>{application.reviewNote && <p className="mt-1">یادداشت مسئول ثبت‌نام: {application.reviewNote}</p>}</div>
        if (['PENDING', 'WAITLISTED', 'APPROVED'].includes(application.status)) {
          applicationPanel = <div className="space-y-3 rounded-lg border p-4"><div><p>وضعیت درخواست: <strong>{statusLabel[application.status] || application.status}</strong></p>{application.reviewNote && <p className="mt-1">یادداشت مسئول ثبت‌نام: {application.reviewNote}</p>}</div><Button variant="outline" size="sm" onClick={() => cancel(program.id)}>لغو درخواست</Button></div>
        }
      } else if (open) {
        applicationPanel = <div className="space-y-3">{application?.status === 'CANCELLED' && <p className="rounded-lg border p-3 text-sm text-muted-foreground">درخواست قبلی لغو شده است.</p>}<form onSubmit={(event) => apply(event, program.id)} className="space-y-4 rounded-lg border p-4">
          <h2 className="font-medium">فرم درخواست حضور</h2>
          <div className="grid gap-4 sm:grid-cols-2"><label className="space-y-1 text-sm">شمارهٔ تماس ضروری<input required minLength={10} maxLength={15} inputMode="tel" value={emergencyContact} onChange={(event) => setEmergencyContact(event.target.value)} className="h-10 w-full rounded-md border bg-background px-3" /></label><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={firstParticipation} onChange={(event) => setFirstParticipation(event.target.checked)} />این نخستین تجربهٔ اعتکاف من است</label></div>
          <label className="block space-y-1 text-sm">نکتهٔ پزشکی یا نیاز ویژه (اختیاری)<textarea maxLength={500} rows={3} value={healthNotes} onChange={(event) => setHealthNotes(event.target.value)} className="w-full rounded-md border bg-background p-3" /></label>
          <label className="flex items-start gap-2 text-sm leading-6"><input type="checkbox" name="commitments" required className="mt-1" /><span>شرایط حضور و پیگیری مسئولان برنامه را می‌پذیرم. ارسال درخواست به‌تنهایی به معنی پذیرش قطعی نیست.</span></label>
          <Button type="submit" variant="primary" disabled={!!busy}>{busy === program.id ? 'در حال ثبت…' : 'ثبت درخواست اعتکاف'}</Button>
        </form></div>
      } else {
        applicationPanel = <p className="rounded-lg border p-4 text-muted-foreground">{program.registrationClosed ? 'مهلت ثبت‌نام به پایان رسیده است.' : 'ثبت‌نام این برنامه هنوز آغاز نشده است.'}</p>
      }
      return <Card key={program.id}><CardHeader><CardTitle className="flex flex-wrap items-center justify-between gap-2 text-lg"><span>{program.title}</span><span className="rounded-full bg-muted px-3 py-1 text-xs font-normal">{program.organization.name}</span></CardTitle></CardHeader><CardContent className="space-y-4 text-sm leading-7">
        {program.description && <p>{program.description}</p>}
        <dl className="grid gap-2 rounded-lg bg-muted/40 p-4 sm:grid-cols-2"><div><dt className="text-muted-foreground">زمان برنامه</dt><dd>{formatDate(program.startsAt)} تا {formatDate(program.endsAt)}</dd></div><div><dt className="text-muted-foreground">محل برگزاری</dt><dd>{program.location || 'پس از تأیید اعلام می‌شود'}</dd></div><div><dt className="text-muted-foreground">مهلت ثبت‌نام</dt><dd>{formatDate(program.registrationClosesAt)}</dd></div><div><dt className="text-muted-foreground">ظرفیت</dt><dd>{program.capacity ? `${Math.max(0, program.capacity - program._count.applications)} جای خالی` : 'بدون محدودیت اعلام‌شده'}</dd></div></dl>
        {applicationPanel}
      </CardContent></Card>
    })}
  </div>
}
