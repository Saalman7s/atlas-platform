'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useReauthRequest } from '@/app/reauth-provider'
import { Alert, AlertDescription, Button, Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'

type Application = { id: string; nationalCode: string | null; gender: string | null; membershipKind: string; clubs: string[]; membershipReason: string; wantsSpecialAccess: boolean; wantsItekaf: boolean; identityDocumentMime: string | null; createdAt: string; status: 'PENDING' | 'APPROVED' | 'REJECTED'; reviewNote: string | null; reviewedAt: string | null; reviewerName: string | null; user: { name: string; phone: string | null } }

export default function RegistrationReviewPage() {
  const privilegedRequest = useReauthRequest()
  const [applications, setApplications] = useState<Application[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')
  const [note, setNote] = useState<Record<string, string>>({})
  const [identityVerified, setIdentityVerified] = useState<Record<string, boolean>>({})
  const [clubMembershipVerified, setClubMembershipVerified] = useState<Record<string, boolean>>({})
  const [statusFilter, setStatusFilter] = useState<'ALL' | Application['status']>('ALL')
  const refresh = useCallback((signal?: AbortSignal) => fetch('/api/registration/review', { signal }).then(async (response) => {
    const body = await response.json()
    if (!response.ok) throw new Error(body.error || 'بارگذاری درخواست‌ها ناموفق بود.')
    if (!signal?.aborted) setApplications(body.applications)
  }).catch((cause) => {
    if (!signal?.aborted) setError(cause instanceof Error ? cause.message : 'بارگذاری درخواست‌ها ناموفق بود.')
  }), [])
  useEffect(() => {
    const controller = new AbortController()
    void refresh(controller.signal)
    return () => controller.abort()
  }, [refresh])
  const filtered = useMemo(() => applications.filter((item) => statusFilter === 'ALL' || item.status === statusFilter), [applications, statusFilter])

  async function review(id: string, status: 'APPROVED' | 'REJECTED') {
    setBusy(id); setError('')
    try {
      const application = applications.find((item) => item.id === id)
      const response = await privilegedRequest(`/api/registration/${id}/review`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status, note: note[id] || '', identityVerified: status === 'APPROVED' && identityVerified[id] === true, wantsItekaf: Boolean(application?.wantsItekaf), clubMembershipVerified: status === 'APPROVED' && clubMembershipVerified[id] === true }) })
      const body = await response.json().catch(() => ({}))
      if (!response.ok) return setError(body.error || 'ثبت نتیجه انجام نشد.')
      await refresh()
    } catch {
      setError('ثبت نتیجه انجام نشد.')
    } finally {
      setBusy('')
    }
  }

  return <div className="mx-auto max-w-4xl space-y-5 p-4 sm:p-6">
    <header><h1 className="text-2xl font-semibold">بررسی درخواست‌های عضویت</h1><p className="mt-2 text-sm text-muted-foreground">با تأیید، سطح دو کاربر ثبت می‌شود و وضعیت عضویت قبلی حفظ می‌شود.</p></header>
    {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
    <div className="flex flex-wrap gap-2">{([['ALL','همه'],['PENDING','در انتظار'],['APPROVED','تأییدشده'],['REJECTED','نیازمند اصلاح']] as const).map(([value,label]) => <Button key={value} size="sm" variant={statusFilter === value ? 'primary' : 'outline'} onClick={() => setStatusFilter(value)}>{label}</Button>)}</div>
    {!filtered.length && <Card><CardContent className="py-8 text-center text-sm text-muted-foreground">درخواستی در این وضعیت وجود ندارد.</CardContent></Card>}
    {filtered.map((item) => <Card key={item.id}><CardHeader><CardTitle className="flex flex-wrap justify-between gap-2 text-base"><span>{item.user.name} · {{ PENDING: 'در انتظار بررسی', APPROVED: 'تأیید شده', REJECTED: 'نیازمند اصلاح' }[item.status]}</span><span className="text-sm font-normal text-muted-foreground">{item.user.phone || 'بدون شماره'}</span></CardTitle></CardHeader><CardContent className="space-y-3 text-sm leading-7">
      {item.reviewerName && <p>بررسی‌شده توسط {item.reviewerName}{item.reviewedAt ? ` · ${new Date(item.reviewedAt).toLocaleDateString('fa-IR')}` : ''}</p>}
      {item.reviewNote && <p>یادداشت: {item.reviewNote}</p>}
      <p>نوع ارتباط: {{ TRAINEE: 'متربی', PARENT: 'والدین', ARKAN: 'ارکان', BASIJ: 'بسیج', PRAYER: 'نمازگزار', PERSONAL: 'کاربر شخصی' }[item.membershipKind] || item.membershipKind} · کد ملی: {item.nationalCode || 'ثبت نشده'}</p><p>{item.membershipReason}</p>
      <p>باشگاه‌ها: {item.clubs.join('، ') || 'انتخاب نشده'} · درخواست‌ها: {[item.wantsSpecialAccess && 'امکانات ویژه', item.wantsItekaf && 'اعتکاف'].filter(Boolean).join('، ')}</p>
      {item.identityDocumentMime ? <div className="space-y-2"><p><a className="text-primary underline" href={`/api/registration/${item.id}/document`} target="_blank" rel="noreferrer">دریافت مدرک هویتی (مخصوص مدیران مجموعه)</a></p><label className="flex items-start gap-2"><input type="checkbox" checked={identityVerified[item.id] === true} onChange={(event) => setIdentityVerified((values) => ({ ...values, [item.id]: event.target.checked }))} className="mt-1" /><span>مدرک را مشاهده کردم و مشخصات آن را با درخواست تطبیق دادم.</span></label></div> : <p className="text-destructive">مدرک هویتی در دسترس نیست؛ تأیید این درخواست ممکن نیست.</p>}
      {item.wantsItekaf && item.clubs.some((club) => ['harakat', 'javanaha', 'basij_sisters'].includes(club)) && <label className="flex items-start gap-2"><input type="checkbox" checked={clubMembershipVerified[item.id] === true} onChange={(event) => setClubMembershipVerified((values) => ({ ...values, [item.id]: event.target.checked }))} className="mt-1" /><span>عضویت واقعی متقاضی در باشگاه انتخابی اعتکاف را بررسی و تأیید کردم.</span></label>}
      <label className="block text-sm">یادداشت برای متقاضی<textarea value={note[item.id] || ''} onChange={(event) => setNote((values) => ({ ...values, [item.id]: event.target.value }))} rows={2} className="mt-1 w-full rounded-md border bg-background p-3" /></label>
      {item.status === 'PENDING' && <div className="flex gap-2"><Button variant="primary" disabled={busy === item.id || !item.identityDocumentMime || identityVerified[item.id] !== true || (item.wantsItekaf && item.clubs.some((club) => ['harakat', 'javanaha', 'basij_sisters'].includes(club)) && clubMembershipVerified[item.id] !== true)} onClick={() => review(item.id, 'APPROVED')}>تأیید عضویت</Button><Button variant="outline" disabled={busy === item.id} onClick={() => review(item.id, 'REJECTED')}>درخواست اصلاح</Button></div>}
    </CardContent></Card>)}
  </div>
}
