'use client'

import Image from 'next/image'
import Link from 'next/link'
import { FormEvent, useEffect, useState } from 'react'
import { Alert, AlertDescription, Button, Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'

type Club = { id: string; slug: string; name: string; summary: string; description: string | null; category: string; capacity: number | null; meetingDay: string | null; status: string; icon: string | null; memberCount: number; postCount: number; membership: { role: string; status: string } | null }
const membershipLabel: Record<string, string> = { REQUESTED: 'در انتظار تأیید', ACTIVE: 'عضو فعال', INACTIVE: 'عضویت لغوشده' }

export default function ClubsPage() {
  const [clubs, setClubs] = useState<Club[]>([])
  const [canCreate, setCanCreate] = useState(false)
  const [canManageAll, setCanManageAll] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [saving, setSaving] = useState(false)

  async function refresh() {
    const response = await fetch('/api/clubs')
    const body = await response.json()
    if (!response.ok) throw new Error(body.error || 'بارگذاری باشگاه‌ها انجام نشد.')
    setClubs(body.clubs); setCanCreate(body.canCreate); setCanManageAll(Boolean(body.canManageAll))
  }
  useEffect(() => {
    let active = true
    fetch('/api/clubs').then(async (response) => {
      const body = await response.json()
      if (!response.ok) throw new Error(body.error || 'بارگذاری باشگاه‌ها انجام نشد.')
      if (active) { setClubs(body.clubs); setCanCreate(body.canCreate); setCanManageAll(Boolean(body.canManageAll)) }
    }).catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'خطا در دریافت باشگاه‌ها') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  async function createClub(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(''); setSuccess('')
    const data = new FormData(event.currentTarget)
    const capacity = String(data.get('capacity') || '').trim()
    const response = await fetch('/api/clubs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({
      name: data.get('name'), slug: data.get('slug'), summary: data.get('summary'), description: data.get('description'), category: data.get('category'), meetingDay: data.get('meetingDay'), capacity: capacity ? Number(capacity) : null,
    }) })
    const body = await response.json().catch(() => ({})); setSaving(false)
    if (!response.ok) return setError(body.error || 'ساخت باشگاه انجام نشد.')
    event.currentTarget.reset(); setSuccess('باشگاه ساخته شد و شما مالک آن هستید.'); await refresh()
  }

  async function membership(clubId: string, method: 'POST' | 'DELETE') {
    setError(''); setSuccess('')
    const response = await fetch(`/api/clubs/${clubId}/membership`, { method })
    const body = await response.json().catch(() => ({}))
    if (!response.ok) return setError(body.error || 'به‌روزرسانی عضویت انجام نشد.')
    setSuccess(method === 'POST' ? 'درخواست عضویت ارسال شد.' : 'عضویت غیرفعال شد.')
    await refresh()
  }

  if (loading) return <p className="p-6 text-sm text-muted-foreground">در حال دریافت باشگاه‌ها…</p>
  return <div className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6">
    <header><h1 className="text-2xl font-semibold">باشگاه‌های رشدانه</h1><p className="mt-2 text-sm leading-7 text-muted-foreground">باشگاه‌های فعال مجموعه، ظرفیت و وضعیت درخواست عضویتتان را ببینید. مسئول هر باشگاه، درخواست‌ها را بررسی می‌کند.</p></header>
    {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}{success && <Alert><AlertDescription>{success}</AlertDescription></Alert>}
    {canCreate && <Card><CardHeader><CardTitle className="text-base">ساخت باشگاه</CardTitle></CardHeader><CardContent><form onSubmit={createClub} className="grid gap-4 sm:grid-cols-2">
      <label className="space-y-1 text-sm">نام باشگاه<input name="name" minLength={2} maxLength={100} required className="h-10 w-full rounded-md border bg-background px-3" /></label>
      <label className="space-y-1 text-sm">شناسهٔ کوتاه انگلیسی<input name="slug" pattern="[a-z0-9]+(-[a-z0-9]+)*" required className="h-10 w-full rounded-md border bg-background px-3" placeholder="ketab-khani" /></label>
      <label className="space-y-1 text-sm">دسته‌بندی<input name="category" minLength={2} maxLength={50} defaultValue="GENERAL" required className="h-10 w-full rounded-md border bg-background px-3" /></label>
      <label className="space-y-1 text-sm">زمان گردهمایی<input name="meetingDay" maxLength={100} className="h-10 w-full rounded-md border bg-background px-3" placeholder="سه‌شنبه‌ها، ساعت ۱۷" /></label>
      <label className="space-y-1 text-sm">ظرفیت (خالی = بدون محدودیت)<input name="capacity" type="number" min="1" max="5000" className="h-10 w-full rounded-md border bg-background px-3" /></label>
      <label className="space-y-1 text-sm sm:col-span-2">خلاصه<input name="summary" minLength={10} maxLength={300} required className="h-10 w-full rounded-md border bg-background px-3" /></label>
      <label className="space-y-1 text-sm sm:col-span-2">توضیحات<textarea name="description" maxLength={3000} rows={3} className="w-full rounded-md border bg-background p-3" /></label>
      <div className="sm:col-span-2"><Button variant="primary" disabled={saving}>{saving ? 'در حال ساخت…' : 'ساخت باشگاه'}</Button></div>
    </form></CardContent></Card>}
    {!clubs.length && <Card><CardContent className="p-6 text-sm text-muted-foreground">هنوز باشگاهی برای این مجموعه تعریف نشده است.</CardContent></Card>}
    <div className="grid gap-4 md:grid-cols-2">{clubs.map((club) => <Card key={club.id}><CardHeader className="flex-row items-center gap-3"><span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-muted/40">{club.icon ? <Image src={club.icon} alt={`نشان ${club.name}`} width={48} height={48} className="size-full object-cover" /> : <span className="text-sm font-bold text-primary">{club.name.slice(0, 2)}</span>}</span><CardTitle className="text-lg"><Link href={`/dashboard/clubs/${club.slug}`} className="hover:underline">{club.name}</Link></CardTitle></CardHeader><CardContent className="space-y-3 text-sm leading-7"><p>{club.summary}</p>{club.description && <p className="text-muted-foreground">{club.description}</p>}<dl className="grid grid-cols-2 gap-2 rounded-lg bg-muted/40 p-3"><div><dt className="text-muted-foreground">اعضای فعال</dt><dd>{club.memberCount}{club.capacity ? ` از ${club.capacity}` : ''}</dd></div><div><dt className="text-muted-foreground">زمان گردهمایی</dt><dd>{club.meetingDay || 'اعلام نشده'}</dd></div></dl>
      {club.membership && <p className="rounded-md border px-3 py-2">{membershipLabel[club.membership.status] || club.membership.status}{club.membership.role !== 'MEMBER' && club.membership.status === 'ACTIVE' ? ' · مدیر باشگاه' : ''}</p>}
      <div className="flex flex-wrap gap-2"><Link className="inline-flex h-9 items-center rounded-md bg-muted px-3 text-sm" href={`/dashboard/clubs/${club.slug}`}>صفحهٔ باشگاه</Link>{canManageAll ? <Link className="inline-flex h-9 items-center rounded-md border px-3 text-sm" href={`/dashboard/clubs/manage?club=${club.id}`}>ورود به پنل باشگاه</Link> : !club.membership || club.membership.status === 'INACTIVE' ? <Button variant="primary" size="sm" disabled={club.status !== 'OPEN'} onClick={() => membership(club.id, 'POST')}>درخواست عضویت</Button> : club.membership.status === 'REQUESTED' ? <Button variant="outline" size="sm" onClick={() => membership(club.id, 'DELETE')}>لغو درخواست</Button> : club.membership.role !== 'MEMBER' ? <Link className="inline-flex h-9 items-center rounded-md border px-3 text-sm" href={`/dashboard/clubs/manage?club=${club.id}`}>ورود به پنل باشگاه</Link> : <Button variant="outline" size="sm" onClick={() => membership(club.id, 'DELETE')}>ترک باشگاه</Button>}</div>
    </CardContent></Card>)}</div>
  </div>
}
