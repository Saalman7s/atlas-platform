'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Button, Card, CardContent } from '@atlas/ui'
import { CalendarDays, CheckCircle2, ChevronLeft, Loader2, MapPin, Tent, Users } from 'lucide-react'

type Program = {
  id: string
  title: string
  description: string | null
  location: string | null
  startsAt: string
  endsAt: string
  registrationClosesAt: string
  registrationOpen: boolean
  registrationClosed: boolean
  capacity: number | null
  status: 'OPEN' | 'CLOSED'
  feeAmountRial: number
  applicationEligible: boolean
  organization: { name: string }
  _count: { applications: number }
}

type Application = { programId: string; status: string; reviewNote: string | null; payments: { status: string; amountRial: number; refNumber: string | null }[] }
type ApiError = { error?: string }

const statusLabels: Record<string, string> = {
  PENDING: 'در انتظار بررسی',
  APPROVED: 'پذیرفته‌شده',
  WAITLISTED: 'فهرست انتظار',
  REJECTED: 'پذیرفته‌نشده',
  CANCELLED: 'لغوشده',
}

const formatDate = (value: string) => new Date(value).toLocaleDateString('fa-IR', { dateStyle: 'long' })

export default function ItekafPage() {
  const [programs, setPrograms] = useState<Program[]>([])
  const [applications, setApplications] = useState<Application[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState<string | null>(null)
  const [emergencyContact, setEmergencyContact] = useState('')
  const [healthNotes, setHealthNotes] = useState('')
  const [firstParticipation, setFirstParticipation] = useState(true)
  const [commitments, setCommitments] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [gatewayReady, setGatewayReady] = useState(false)
  const [canManage, setCanManage] = useState(false)
  const [level2Approved, setLevel2Approved] = useState(false)

  const fetchData = useCallback(async () => {
    const response = await fetch('/api/itekaf/applications', { cache: 'no-store' })
    const body = await response.json() as ApiError & { programs?: Program[]; applications?: Application[]; gatewayReady?: boolean; canManage?: boolean; level2Approved?: boolean }
    if (!response.ok) throw new Error(body.error || 'دریافت برنامه‌های اعتکاف ممکن نشد.')
    return { programs: body.programs ?? [], applications: body.applications ?? [], gatewayReady: Boolean(body.gatewayReady), canManage: Boolean(body.canManage), level2Approved: Boolean(body.level2Approved) }
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await fetchData()
      setPrograms(data.programs)
      setApplications(data.applications)
      setGatewayReady(data.gatewayReady)
      setCanManage(data.canManage)
      setError('')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'ارتباط با سامانه برقرار نشد.')
    } finally {
      setLoading(false)
    }
  }, [fetchData])

  useEffect(() => {
    let active = true
    void fetchData().then((data) => {
      if (!active) return
      setPrograms(data.programs)
      setApplications(data.applications)
      setGatewayReady(data.gatewayReady)
      setCanManage(data.canManage)
      setLevel2Approved(data.level2Approved)
      setError('')
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : 'ارتباط با سامانه برقرار نشد.')
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [fetchData])

  const apply = async (programId: string) => {
    setBusy(true)
    setNotice('')
    setError('')
    try {
      const response = await fetch('/api/itekaf/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ programId, answers: { emergencyContact, healthNotes, firstParticipation, commitments } }),
      })
      const body = await response.json() as ApiError & { application?: { status: string } }
      if (!response.ok) throw new Error(body.error || 'ثبت درخواست انجام نشد.')
      setNotice(body.application?.status === 'WAITLISTED' ? 'درخواست در فهرست انتظار ثبت شد.' : 'درخواست شما ثبت شد و برای بررسی ارسال شد.')
      setSelected(null)
      setEmergencyContact('')
      setHealthNotes('')
      setCommitments(false)
      await load()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'ثبت درخواست انجام نشد.')
    } finally {
      setBusy(false)
    }
  }

  const cancel = async (programId: string) => {
    if (!window.confirm('درخواست ثبت‌نام این برنامه لغو شود؟')) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const response = await fetch(`/api/itekaf/applications/${programId}`, { method: 'DELETE' })
      const body = await response.json() as ApiError & { promoted?: boolean }
      if (!response.ok) throw new Error(body.error || 'لغو درخواست انجام نشد.')
      setNotice(body.promoted ? 'درخواست لغو شد و نفر بعدی از فهرست انتظار به صف بررسی رفت.' : 'درخواست شما لغو شد.')
      await load()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'لغو درخواست انجام نشد.')
    } finally {
      setBusy(false)
    }
  }

  const startPayment = async (programId: string) => {
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/itekaf/payments', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ programId }),
      })
      const body = await response.json() as ApiError & { paymentUrl?: string }
      if (!response.ok || !body.paymentUrl) throw new Error(body.error || 'ساخت درخواست پرداخت انجام نشد.')
      window.location.assign(body.paymentUrl)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'ارتباط با درگاه برقرار نشد.')
      setBusy(false)
    }
  }

  const applicationByProgram = new Map(applications.map((application) => [application.programId, application]))

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4 md:p-6" dir="rtl">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/dashboard" aria-label="بازگشت" className="text-muted-foreground"><ChevronLeft className="h-5 w-5" /></Link>
          <div>
            <h1 className="text-xl font-black">ثبت‌نام اعتکاف</h1>
            <p className="text-sm text-muted-foreground">برنامه‌های مجموعهٔ شما</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <Link href="/dashboard/payment" className="text-primary">سوابق پرداخت</Link>
          {canManage && <><Link href="/dashboard/itekaf/manage" className="text-primary">پنل راهبر اعتکاف</Link><Link href="/dashboard/registration/review" className="text-primary">بررسی ثبت‌نام اولیه</Link></>}
        </div>
      </header>

      {notice && <p role="status" className="rounded-lg bg-emerald-500/10 p-3 text-sm text-emerald-700">{notice}</p>}
      {error && <div role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error} <button className="mr-2 underline" onClick={() => void load()}>تلاش دوباره</button></div>}

      {!loading && !level2Approved && (
        <Card><CardContent className="space-y-3 p-5">
          <h2 className="font-bold">احراز هویت سطح ۲ لازم است</h2>
          <p className="text-sm leading-7 text-muted-foreground">برای ورود به فرم ثبت‌نام اعتکاف، ابتدا احراز هویت سطح ۲ و تأیید راهبر را کامل کنید. پس از تأیید، فرم ثبت‌نام برای شما باز می‌شود.</p>
          <Link href="/dashboard/registration"><Button>تکمیل احراز هویت سطح ۲</Button></Link>
        </CardContent></Card>
      )}

      {loading ? <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div> : programs.length === 0 ? (
        <Card><CardContent className="p-8 text-center text-muted-foreground">هنوز برنامهٔ اعتکافی برای مجموعهٔ شما منتشر نشده است.</CardContent></Card>
      ) : programs.map((program) => {
        const application = applicationByProgram.get(program.id)
        const capacityFull = program.capacity !== null && program._count.applications >= program.capacity
        return (
          <Card key={program.id}>
            <CardContent className="space-y-4 p-5">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-primary/10 p-3 text-primary"><Tent className="h-6 w-6" /></div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-bold">{program.title}</h2>
                    {application && <span className="rounded-full bg-muted px-2.5 py-1 text-xs">{statusLabels[application.status] ?? application.status}</span>}
                  </div>
                  <p className="text-sm text-muted-foreground">{program.organization.name}</p>
                </div>
              </div>
              {program.description && <p className="whitespace-pre-wrap text-sm leading-7">{program.description}</p>}
              <div className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
                <span className="flex items-center gap-2"><CalendarDays className="h-4 w-4" />{formatDate(program.startsAt)} تا {formatDate(program.endsAt)}</span>
                <span className="flex items-center gap-2"><MapPin className="h-4 w-4" />{program.location || 'محل اعلام نشده'}</span>
                <span className="flex items-center gap-2"><Users className="h-4 w-4" />{program._count.applications}{program.capacity === null ? ' ثبت‌نام' : ` از ${program.capacity} ظرفیت`}</span>
                <span>هزینه: {program.feeAmountRial > 0 ? `${Math.round(program.feeAmountRial / 10).toLocaleString('fa-IR')} تومان` : 'رایگان'}</span>
                <span className="text-xs sm:col-span-2 text-muted-foreground">اعضای باشگاه حرکت: ۱٬۰۰۰٬۰۰۰ تومان · افراد خارج از باشگاه حرکت: ۱٬۵۰۰٬۰۰۰ تومان</span>
                <span>پایان مهلت: {formatDate(program.registrationClosesAt)}</span>
              </div>
              {application?.reviewNote && <p className="rounded-md bg-muted p-3 text-sm">یادداشت مدیر: {application.reviewNote}</p>}
              {application?.status === 'APPROVED' && program.feeAmountRial > 0 && application.payments[0]?.status !== 'PAID' && (
                <div className="space-y-2">
                  {!gatewayReady && <p className="text-sm text-amber-700">درگاه پرداخت هنوز در این محیط راه‌اندازی نشده است.</p>}
                  <Button disabled={busy || !gatewayReady} onClick={() => void startPayment(program.id)}>{application.payments[0]?.status === 'PENDING' ? 'ادامهٔ پرداخت' : 'پرداخت هزینهٔ اعتکاف'}</Button>
                </div>
              )}
              {application?.payments[0]?.status === 'PAID' && <p className="text-sm font-medium text-emerald-700">هزینهٔ برنامه پرداخت شده است.</p>}
              {application && application.status !== 'CANCELLED' ? (
                <Button variant="outline" disabled={busy || new Date(program.startsAt) <= new Date() || application.payments[0]?.status === 'PAID'} onClick={() => void cancel(program.id)}>لغو درخواست</Button>
              ) : program.registrationOpen && program.applicationEligible ? (
                <Button onClick={() => { setSelected(selected === program.id ? null : program.id); setError('') }}>درخواست ثبت‌نام</Button>
              ) : !application && !program.applicationEligible ? (
                <p className="text-sm text-muted-foreground">{!level2Approved ? 'ابتدا احراز هویت سطح ۲ را تکمیل و تأیید کنید.' : 'این برنامه برای مجموعهٔ شما فعال نیست.'} <Link className="text-primary underline" href="/dashboard/registration">تکمیل اطلاعات سطح ۲</Link></p>
              ) : <p className="text-sm text-muted-foreground">{capacityFull ? 'ظرفیت تکمیل شده؛ درخواست جدید در فهرست انتظار قرار می‌گیرد.' : 'مهلت ثبت‌نام این برنامه باز نیست.'}</p>}
              {selected === program.id ? (
                <form className="space-y-3 rounded-xl border p-4" onSubmit={(event) => { event.preventDefault(); void apply(program.id) }}>
                  <label className="block space-y-1 text-sm"><span>شمارهٔ تماس اضطراری</span><input required inputMode="tel" autoComplete="tel" value={emergencyContact} onChange={(event) => setEmergencyContact(event.target.value)} className="w-full rounded-md border bg-background px-3 py-2" placeholder="09xxxxxxxxx" /></label>
                  <label className="block space-y-1 text-sm"><span>نکتهٔ سلامت یا نیاز ویژه (اختیاری)</span><textarea maxLength={500} value={healthNotes} onChange={(event) => setHealthNotes(event.target.value)} className="w-full rounded-md border bg-background px-3 py-2" rows={3} /></label>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={firstParticipation} onChange={(event) => setFirstParticipation(event.target.checked)} />این نخستین حضور من در اعتکاف است.</label>
                  <label className="flex items-start gap-2 text-sm"><input type="checkbox" required checked={commitments} onChange={(event) => setCommitments(event.target.checked)} /><span>قوانین و تعهدهای برنامه را خوانده‌ام و می‌پذیرم.</span></label>
                  <div className="flex gap-2"><Button type="submit" disabled={busy || !commitments}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="ml-1 h-4 w-4" />}ارسال درخواست</Button><Button type="button" variant="outline" onClick={() => setSelected(null)}>انصراف</Button></div>
                </form>
              ) : null}
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
