'use client'

import { useEffect, useState } from 'react'
import { Alert, AlertDescription, Button, Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'

type Application = { id: string; nationalCode: string | null; gender: string | null; membershipKind: string; clubs: string[]; membershipReason: string; wantsSpecialAccess: boolean; wantsItekaf: boolean; identityDocumentMime: string | null; createdAt: string; user: { name: string; phone: string | null } }

export default function RegistrationReviewPage() {
  const [applications, setApplications] = useState<Application[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')
  const [note, setNote] = useState<Record<string, string>>({})
  const [identityVerified, setIdentityVerified] = useState<Record<string, boolean>>({})
  const refresh = () => fetch('/api/registration/review').then(async (response) => {
    const body = await response.json()
    if (!response.ok) throw new Error(body.error || 'بارگذاری درخواست‌ها ناموفق بود.')
    setApplications(body.applications)
  }).catch((cause) => setError(cause instanceof Error ? cause.message : 'بارگذاری درخواست‌ها ناموفق بود.'))
  useEffect(() => { void refresh() }, [])

  async function review(id: string, status: 'APPROVED' | 'REJECTED') {
    setBusy(id); setError('')
    const response = await fetch(`/api/registration/${id}/review`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status, note: note[id] || '', identityVerified: status === 'APPROVED' && identityVerified[id] === true }) })
    const body = await response.json().catch(() => ({}))
    setBusy('')
    if (!response.ok) return setError(body.error || 'ثبت نتیجه انجام نشد.')
    setApplications((items) => items.filter((item) => item.id !== id))
  }

  return <div className="mx-auto max-w-4xl space-y-5 p-4 sm:p-6">
    <header><h1 className="text-2xl font-semibold">بررسی درخواست‌های عضویت</h1><p className="mt-2 text-sm text-muted-foreground">با تأیید، عضویت کاربر در مجموعه فعال می‌شود.</p></header>
    {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
    {!applications.length && <Card><CardContent className="py-8 text-center text-sm text-muted-foreground">درخواست در انتظار بررسی وجود ندارد.</CardContent></Card>}
    {applications.map((item) => <Card key={item.id}><CardHeader><CardTitle className="flex flex-wrap justify-between gap-2 text-base"><span>{item.user.name}</span><span className="text-sm font-normal text-muted-foreground">{item.user.phone || 'بدون شماره'}</span></CardTitle></CardHeader><CardContent className="space-y-3 text-sm leading-7">
      <p>نوع ارتباط: {item.membershipKind} · کد ملی: {item.nationalCode || 'ثبت نشده'}</p><p>{item.membershipReason}</p>
      <p>باشگاه‌ها: {item.clubs.join('، ') || 'انتخاب نشده'} · درخواست‌ها: {[item.wantsSpecialAccess && 'امکانات ویژه', item.wantsItekaf && 'اعتکاف'].filter(Boolean).join('، ')}</p>
      {item.identityDocumentMime ? <div className="space-y-2"><p><a className="text-primary underline" href={`/api/registration/${item.id}/document`} target="_blank" rel="noreferrer">دریافت مدرک هویتی (مخصوص مدیران مجموعه)</a></p><label className="flex items-start gap-2"><input type="checkbox" checked={identityVerified[item.id] === true} onChange={(event) => setIdentityVerified((values) => ({ ...values, [item.id]: event.target.checked }))} className="mt-1" /><span>مدرک را مشاهده کردم و مشخصات آن را با درخواست تطبیق دادم.</span></label></div> : <p className="text-destructive">مدرک هویتی در دسترس نیست؛ تأیید این درخواست ممکن نیست.</p>}
      <label className="block text-sm">یادداشت برای متقاضی<textarea value={note[item.id] || ''} onChange={(event) => setNote((values) => ({ ...values, [item.id]: event.target.value }))} rows={2} className="mt-1 w-full rounded-md border bg-background p-3" /></label>
      <div className="flex gap-2"><Button variant="primary" disabled={busy === item.id || !item.identityDocumentMime || identityVerified[item.id] !== true} onClick={() => review(item.id, 'APPROVED')}>تأیید عضویت</Button><Button variant="outline" disabled={busy === item.id} onClick={() => review(item.id, 'REJECTED')}>درخواست اصلاح</Button></div>
    </CardContent></Card>)}
  </div>
}
