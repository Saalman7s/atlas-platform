'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Button, Card, CardContent } from '@atlas/ui'
import { CalendarDays, CheckCircle2, ChevronLeft, Copy, Loader2, MapPin, Tent, Users } from 'lucide-react'
import { ITEKAF_APPLICATION_STATUS_LABELS } from '@/bonyad/lib/itekaf/statuses'
import { PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS } from '@/bonyad/lib/payments/status'
import { formatCardNumber, formatIban } from '@/bonyad/lib/payments/card-accounts'
import { PageHeader } from '@/components/common/page-header'
import { EmptyState } from '@/components/common/empty-state'
import { LoadingState } from '@/components/common/loading-state'

const normalizeMobile = (value: string): string | null => {
  if (typeof value !== 'string') return null
  const digits = value.trim()
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/[\s()-]/g, '').replace(/^\+98/, '0').replace(/^0098/, '0')
  return /^09\d{9}$/.test(digits) ? digits : null
}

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

type Payment = {
  id: string
  method: 'ZIBAL' | 'CARD_TO_CARD'
  status: string
  amountRial: number
  refNumber: string | null
  reviewNote: string | null
  destinationCardNumber: string | null
  destinationCardHolder: string | null
  cardTransferRef: string | null
  receiptUploadedAt: string | null
  createdAt: string
}
type Application = { programId: string; status: string; reviewNote: string | null; payments: Payment[] }
type ApiError = { error?: string }

const formatDate = (value: string) => new Date(value).toLocaleDateString('fa-IR', { dateStyle: 'long' })
const formatToman = (rial: number) => `${Math.round(rial / 10).toLocaleString('fa-IR')} تومان`
const formatDateTime = (value: string) => new Date(value).toLocaleString('fa-IR', { dateStyle: 'medium', timeStyle: 'short' })

type CardOption = { id: string; cardNumber: string; holderName: string; bankName: string | null; iban: string | null; label: string | null }
type MethodsData = {
  applicationStatus: string
  gatewayReady: boolean
  cardToCardAvailable: boolean
  feeAmountRial: number
  cards: CardOption[]
  latestPayment: Payment | null
}

function CardPaymentPanel({ program, application, onChanged, onZibal, busy }: {
  program: Program
  application: Application
  onChanged: () => Promise<void>
  onZibal: (programId: string) => Promise<void>
  busy: boolean
}) {
  const [methods, setMethods] = useState<MethodsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [cardAccountId, setCardAccountId] = useState('')
  const [receipt, setReceipt] = useState<File | null>(null)
  const [payerName, setPayerName] = useState('')
  const [transferRef, setTransferRef] = useState('')
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [copied, setCopied] = useState('')

  const loadMethods = useCallback(async () => {
    try {
      const response = await fetch(`/api/itekaf/payment-methods?programId=${encodeURIComponent(program.id)}`, { cache: 'no-store' })
      const body = await response.json() as ApiError & Partial<MethodsData>
      if (!response.ok) throw new Error(body.error || 'دریافت روش‌های پرداخت ممکن نشد.')
      setMethods({
        applicationStatus: body.applicationStatus ?? application.status,
        gatewayReady: Boolean(body.gatewayReady),
        cardToCardAvailable: Boolean(body.cardToCardAvailable),
        feeAmountRial: body.feeAmountRial ?? program.feeAmountRial,
        cards: body.cards ?? [],
        latestPayment: body.latestPayment ?? application.payments[0] ?? null,
      })
      setCardAccountId((current) => current || body.cards?.[0]?.id || '')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'دریافت روش‌های پرداخت ممکن نشد.')
    } finally {
      setLoading(false)
    }
  }, [program.id, program.feeAmountRial, application.status, application.payments])

  useEffect(() => {
    let active = true
    async function run() {
      if (!active) return
      await loadMethods()
    }
    void run()
    return () => { active = false }
  }, [loadMethods])

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(value)
      setTimeout(() => setCopied(''), 1800)
    } catch { setError('کپی شماره کارت ممکن نشد؛ شماره را دستی بردارید.') }
  }

  const submitReceipt = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!receipt) { setError('فایل فیش واریزی را انتخاب کنید.'); return }
    if (!cardAccountId) { setError('کارت مقصد را انتخاب کنید.'); return }
    setSubmitting(true)
    setError('')
    setNotice('')
    try {
      const form = new FormData()
      form.set('programId', program.id)
      form.set('cardAccountId', cardAccountId)
      form.set('receipt', receipt)
      form.set('payerName', payerName)
      form.set('cardTransferRef', transferRef)
      form.set('note', note)
      const response = await fetch('/api/itekaf/payments/card-to-card', { method: 'POST', body: form })
      const body = await response.json() as ApiError
      if (!response.ok) throw new Error(body.error || 'ثبت فیش واریزی انجام نشد.')
      setReceipt(null)
      setPayerName('')
      setTransferRef('')
      setNote('')
      setNotice('فیش واریزی ثبت شد و در انتظار بررسی مدیر مجموعه است.')
      await onChanged()
      await loadMethods()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'ثبت فیش واریزی انجام نشد.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <div className="flex justify-center py-4"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>

  const latest = methods?.latestPayment ?? application.payments[0] ?? null
  const rejected = latest?.method === 'CARD_TO_CARD' && latest?.status === 'REJECTED'
  const fee = methods?.feeAmountRial ?? program.feeAmountRial

  return (
    <div className="space-y-3 rounded-xl border p-4">
      {notice && <p role="status" className="rounded-lg bg-emerald-500/10 p-3 text-sm text-emerald-700">{notice}</p>}
      {error && <div role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</div>}

      {application.status === 'PAYMENT_REVIEW' && (
        <div className="space-y-1">
          <p className="font-medium text-amber-700">وضعیت: بررسی واریزی</p>
          <p className="text-sm text-muted-foreground">فیش شما ثبت شده و مدیر مجموعه آن را بررسی می‌کند. تا تعیین نتیجه نیازی به ارسال دوباره نیست.</p>
          {latest && (
            <p className="text-xs text-muted-foreground">
              مبلغ: {formatToman(latest.amountRial)} · کارت مقصد: <span dir="ltr">{latest.destinationCardNumber ? formatCardNumber(latest.destinationCardNumber) : '—'}</span>
              {latest.createdAt ? ` · زمان ثبت فیش: ${formatDateTime(latest.createdAt)}` : ''}
            </p>
          )}
        </div>
      )}

      {application.status === 'COMPLETED' && (
        <p className="text-sm font-medium text-emerald-700">ثبت‌نام شما تکمیل شده و پرداخت آن تأیید شده است.</p>
      )}

      {application.status === 'APPROVED' && rejected && latest && (
        <div className="space-y-1 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
          <p className="font-medium">فیش قبلی تأیید نشد.</p>
          {latest.reviewNote && <p>دلیل: {latest.reviewNote}</p>}
          <p>فیش درست را در فرم زیر دوباره بارگذاری کنید.</p>
        </div>
      )}

      {application.status === 'APPROVED' && fee > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold">پرداخت هزینهٔ ثبت‌نام</h3>
            <span className="text-sm font-medium">مبلغ قابل پرداخت: {formatToman(fee)}</span>
          </div>

          {methods && methods.cards.length > 0 ? (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">کارت مقصد را انتخاب کنید، مبلغ را کارت‌به‌کارت واریز کنید و فیش را بارگذاری کنید.</p>
              {methods.cards.map((card) => (
                <label key={card.id} className={`flex cursor-pointer flex-col gap-1 rounded-lg border p-3 text-sm ${cardAccountId === card.id ? 'border-primary bg-primary/5' : ''}`}>
                  <span className="flex items-center gap-2 font-medium">
                    <input type="radio" name={`card-${program.id}`} checked={cardAccountId === card.id} onChange={() => setCardAccountId(card.id)} />
                    {card.holderName}
                    {card.label && <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{card.label}</span>}
                  </span>
                  <span className="flex flex-wrap items-center gap-2" dir="ltr">
                    <span className="font-mono">{formatCardNumber(card.cardNumber)}</span>
                    <button type="button" className="inline-flex items-center gap-1 rounded border px-2 py-1 text-xs" onClick={() => void copy(card.cardNumber)}>
                      <Copy className="h-3 w-3" />{copied === card.cardNumber ? 'کپی شد' : 'کپی'}
                    </button>
                  </span>
                  {card.bankName && <span className="text-xs text-muted-foreground">بانک: {card.bankName}</span>}
                  {card.iban && <span className="text-xs text-muted-foreground" dir="ltr">شبا: {formatIban(card.iban)}</span>}
                </label>
              ))}

              <form className="space-y-2 rounded-lg bg-muted/40 p-3" onSubmit={(event) => void submitReceipt(event)}>
                <p className="text-sm font-medium">بارگذاری فیش واریزی</p>
                <label className="block space-y-1 text-sm"><span>فایل فیش (تصویر یا PDF، حداکثر ۵ مگابایت)</span>
                  <input type="file" required accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(event) => setReceipt(event.target.files?.[0] ?? null)} className="block w-full rounded-md border bg-background p-2 text-sm" />
                </label>
                <div className="grid gap-2 sm:grid-cols-2">
                  <label className="block space-y-1 text-sm"><span>نام واریزکننده (اختیاری)</span><input maxLength={100} value={payerName} onChange={(event) => setPayerName(event.target.value)} className="w-full rounded-md border bg-background px-3 py-2" /></label>
                  <label className="block space-y-1 text-sm"><span>کد پیگیری واریز (اختیاری)</span><input maxLength={80} dir="ltr" value={transferRef} onChange={(event) => setTransferRef(event.target.value)} className="w-full rounded-md border bg-background px-3 py-2" /></label>
                </div>
                <label className="block space-y-1 text-sm"><span>توضیح (اختیاری)</span><textarea maxLength={500} rows={2} value={note} onChange={(event) => setNote(event.target.value)} className="w-full rounded-md border bg-background px-3 py-2" /></label>
                <Button type="submit" disabled={submitting || busy || !receipt || !cardAccountId}>{submitting ? <Loader2 className="ml-1 h-4 w-4 animate-spin" /> : null}ارسال فیش برای بررسی</Button>
                <p className="text-xs text-muted-foreground">ارسال فیش به معنی تأیید پرداخت نیست؛ ثبت‌نام پس از بررسی و تأیید مدیر تکمیل می‌شود.</p>
              </form>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">در حال حاضر کارت واریزی فعالی برای این مجموعه تعریف نشده است. لطفاً با مدیر مجموعه هماهنگ کنید.</p>
          )}

          {methods?.gatewayReady && (
            <div className="space-y-2 border-t pt-3">
              <p className="text-sm text-muted-foreground">یا پرداخت آنلاین مستقیم با درگاه زیبال:</p>
              <Button variant="outline" disabled={busy} onClick={() => void onZibal(program.id)}>
                {application.payments[0]?.method === 'ZIBAL' && application.payments[0]?.status === 'PENDING' ? 'ادامهٔ پرداخت زیبال' : 'پرداخت امن با زیبال'}
              </Button>
            </div>
          )}
        </>
      )}
      {application.status === 'APPROVED' && fee <= 0 && <p className="text-sm font-medium text-emerald-700">این برنامه رایگان است.</p>}
      {latest?.method && latest?.status && application.status !== 'APPROVED' && application.status !== 'PAYMENT_REVIEW' && (
        <p className="text-xs text-muted-foreground">آخرین پرداخت: {PAYMENT_METHOD_LABELS[latest.method]} · {PAYMENT_STATUS_LABELS[latest.status as keyof typeof PAYMENT_STATUS_LABELS] ?? latest.status}</p>
      )}
    </div>
  )
}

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
  const [canManage, setCanManage] = useState(false)
  const [level2Approved, setLevel2Approved] = useState(false)

  const fetchData = useCallback(async () => {
    const response = await fetch('/api/itekaf/applications', { cache: 'no-store' })
    const body = await response.json() as ApiError & { programs?: Program[]; applications?: Application[]; gatewayReady?: boolean; canManage?: boolean; level2Approved?: boolean }
    if (!response.ok) throw new Error(body.error || 'دریافت برنامه‌های اعتکاف ممکن نشد.')
    return { programs: body.programs ?? [], applications: body.applications ?? [], canManage: Boolean(body.canManage), level2Approved: Boolean(body.level2Approved) }
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await fetchData()
      setPrograms(data.programs)
      setApplications(data.applications)
      setCanManage(data.canManage)
      setLevel2Approved(data.level2Approved)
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
      setCanManage(data.canManage)
      setLevel2Approved(data.level2Approved)
      setError('')
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : 'ارتباط با سامانه برقرار نشد.')
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [fetchData])

  const apply = async (programId: string) => {
    if (!normalizeMobile(emergencyContact)) {
      setError('شمارهٔ تماس اضطراری باید یک شمارهٔ موبایل معتبر (۰۹xxxxxxxxx) باشد.')
      return
    }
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
      setError(reason instanceof Error ? reason.message : 'ساخت درخواست پرداخت انجام نشد.')
    } finally {
      setBusy(false)
    }
  }

  const applicationByProgram = new Map(applications.map((application) => [application.programId, application]))

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4 md:p-6" dir="rtl">
          <PageHeader title="ثبت‌نام اعتکاف" description="برنامه‌های مجموعهٔ شما" backHref="/dashboard" />

      {notice && <p role="status" className="rounded-lg bg-emerald-500/10 p-3 text-sm text-emerald-700">{notice}</p>}
      {error && <div role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error} <button className="mr-2 underline" onClick={() => void load()}>تلاش دوباره</button></div>}

      {!loading && !level2Approved && (
        <Card><CardContent className="space-y-3 p-5">
          <h2 className="font-bold">احراز هویت سطح ۲ لازم است</h2>
          <p className="text-sm leading-7 text-muted-foreground">برای ورود به فرم ثبت‌نام اعتکاف، ابتدا احراز هویت سطح ۲ و تأیید راهبر را کامل کنید. پس از تأیید، فرم ثبت‌نام برای شما باز می‌شود.</p>
          <Link href="/dashboard/registration"><Button>تکمیل احراز هویت سطح ۲</Button></Link>
        </CardContent></Card>
      )}

      {loading ? <LoadingState lines={4} /> : programs.length === 0 ? (
        <EmptyState title="هنوز برنامهٔ اعتکافی منتشر نشده" description="برای مجموعهٔ شما برنامهٔ اعتکافی در دسترس نیست." />
      ) : programs.map((program) => {
        const application = applicationByProgram.get(program.id)
        const capacityFull = program.capacity !== null && program._count.applications >= program.capacity
        const payLocked = application?.status === 'PAYMENT_REVIEW' || application?.status === 'COMPLETED'
          || application?.payments[0]?.status === 'PAID' || application?.payments[0]?.status === 'AWAITING_REVIEW'
        return (
          <Card key={program.id}>
            <CardContent className="space-y-4 p-5">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-primary/10 p-3 text-primary"><Tent className="h-6 w-6" /></div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-bold">{program.title}</h2>
                    {application && <span className="rounded-full bg-muted px-2.5 py-1 text-xs">{ITEKAF_APPLICATION_STATUS_LABELS[application.status] ?? application.status}</span>}
                  </div>
                  <p className="text-sm text-muted-foreground">{program.organization.name}</p>
                </div>
              </div>
              {program.description && <p className="whitespace-pre-wrap text-sm leading-7">{program.description}</p>}
              <div className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
                <span className="flex items-center gap-2"><CalendarDays className="h-4 w-4" />{formatDate(program.startsAt)} تا {formatDate(program.endsAt)}</span>
                <span className="flex items-center gap-2"><MapPin className="h-4 w-4" />{program.location || 'محل اعلام نشده'}</span>
                <span className="flex items-center gap-2"><Users className="h-4 w-4" />{program._count.applications}{program.capacity === null ? ' ثبت‌نام' : ` از ${program.capacity} ظرفیت`}</span>
                <span>هزینه: {program.feeAmountRial > 0 ? formatToman(program.feeAmountRial) : 'رایگان'}</span>
                <span className="text-xs text-muted-foreground sm:col-span-2">اعضای باشگاه حرکت: ۱٬۰۰۰٬۰۰۰ تومان · افراد خارج از باشگاه حرکت: ۱٬۵۰۰٬۰۰۰ تومان</span>
                <span>پایان مهلت: {formatDate(program.registrationClosesAt)}</span>
              </div>
              {application?.reviewNote && <p className="rounded-md bg-muted p-3 text-sm">یادداشت مدیر: {application.reviewNote}</p>}
              {application && ['APPROVED', 'PAYMENT_REVIEW', 'COMPLETED'].includes(application.status) && (
                <CardPaymentPanel key={`${program.id}:${application.status}`} program={program} application={application} onChanged={load} onZibal={startPayment} busy={busy} />
              )}
              {application?.payments[0]?.status === 'PAID' && <p className="text-sm font-medium text-emerald-700">هزینهٔ برنامه پرداخت شده است.</p>}
              {application && application.status !== 'CANCELLED' ? (
                <Button variant="outline" disabled={busy || new Date(program.startsAt) <= new Date() || payLocked} onClick={() => void cancel(program.id)}>لغو درخواست</Button>
              ) : program.registrationOpen && program.applicationEligible ? (
                <Button onClick={() => { setSelected(selected === program.id ? null : program.id); setError('') }}>درخواست ثبت‌نام</Button>
              ) : !application && !program.applicationEligible ? (
                <p className="text-sm text-muted-foreground">{!level2Approved ? 'ابتدا احراز هویت سطح ۲ را تکمیل و تأیید کنید.' : 'این برنامه برای مجموعهٔ شما فعال نیست.'} <Link className="text-primary underline" href="/dashboard/registration">تکمیل اطلاعات سطح ۲</Link></p>
              ) : <p className="text-sm text-muted-foreground">{capacityFull ? 'ظرفیت تکمیل شده؛ درخواست جدید در فهرست انتظار قرار می‌گیرد.' : 'مهلت ثبت‌نام این برنامه باز نیست.'}</p>}
              {selected === program.id ? (
                <form className="space-y-3 rounded-xl border p-4" onSubmit={(event) => { event.preventDefault(); void apply(program.id) }}>
                  <label className="block space-y-1 text-sm"><span>شمارهٔ تماس اضطراری</span><input required inputMode="tel" autoComplete="tel" value={emergencyContact} onChange={(event) => setEmergencyContact(event.target.value)} className={`w-full rounded-md border bg-background px-3 py-2 ${emergencyContact && !normalizeMobile(emergencyContact) ? 'border-destructive' : ''}`} placeholder="09xxxxxxxxx" />{emergencyContact && !normalizeMobile(emergencyContact) && <span className="text-xs text-destructive">شمارهٔ موبایل معتبر نیست.</span>}</label>
                  <label className="block space-y-1 text-sm"><span>نکتهٔ سلامت یا نیاز ویژه (اختیاری)</span><textarea maxLength={500} value={healthNotes} onChange={(event) => setHealthNotes(event.target.value)} className="w-full rounded-md border bg-background px-3 py-2" rows={3} /></label>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={firstParticipation} onChange={(event) => setFirstParticipation(event.target.checked)} />این نخستین حضور من در اعتکاف است.</label>
                  <label className="flex items-start gap-2 text-sm"><input type="checkbox" required checked={commitments} onChange={(event) => setCommitments(event.target.checked)} /><span>قوانین و تعهدهای برنامه را خوانده‌ام و می‌پذیرم.</span></label>
                  <div className="flex gap-2"><Button type="submit" disabled={busy || !commitments || !normalizeMobile(emergencyContact)}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="ml-1 h-4 w-4" />}ارسال درخواست</Button><Button type="button" variant="outline" onClick={() => setSelected(null)}>انصراف</Button></div>
                </form>
              ) : null}
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
