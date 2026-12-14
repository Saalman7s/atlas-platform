'use client'

import Link from 'next/link'
import { useReauthRequest } from '@/app/reauth-provider'
import { FormEvent, useEffect, useState } from 'react'
import { Alert, AlertDescription, Button, Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'

type Club = { id: string; name: string; membership: { role: string; status: string } | null }
type Member = { id: string; role: string; status: string; joinedAt: string; user: { id: string; name: string } }
type ClubDetails = {
  id: string; slug: string; name: string; summary: string; description: string | null; category: string
  capacity: number | null; meetingDay: string | null; status: string; icon: string | null
}
type Activity = { id: string; content: string; status: string; createdAt: string; author: { name: string } | null }
type ClubForm = { name: string; summary: string; description: string; category: string; meetingDay: string; capacity: string; status: string }
const statusLabel: Record<string, string> = { REQUESTED: 'در انتظار بررسی', ACTIVE: 'عضو فعال', INACTIVE: 'غیرفعال' }
const roleLabel: Record<string, string> = { MEMBER: 'عضو', MANAGER: 'مدیر', OWNER: 'مالک' }
const clubStatusLabel: Record<string, string> = { OPEN: 'باز برای عضویت', FULL: 'تکمیل ظرفیت', CLOSED: 'بسته' }

function toForm(club: ClubDetails): ClubForm {
  return {
    name: club.name,
    summary: club.summary,
    description: club.description ?? '',
    category: club.category,
    meetingDay: club.meetingDay ?? '',
    capacity: club.capacity === null ? '' : String(club.capacity),
    status: club.status,
  }
}

function faDate(value: string) {
  return new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' }).format(new Date(value))
}

export default function ClubManager({ initialClubId }: { initialClubId: string }) {
  const privilegedRequest = useReauthRequest()
  const [clubs, setClubs] = useState<Club[]>([])
  const [clubId, setClubId] = useState(initialClubId)
  const [club, setClub] = useState<ClubDetails | null>(null)
  const [members, setMembers] = useState<Member[]>([])
  const [activities, setActivities] = useState<Activity[]>([])
  const [form, setForm] = useState<ClubForm | null>(null)
  const [activityText, setActivityText] = useState('')
  const [canDelegate, setCanDelegate] = useState(false)
  const [loading, setLoading] = useState(true)
  const [savingInfo, setSavingInfo] = useState(false)
  const [savingActivity, setSavingActivity] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let active = true
    fetch('/api/clubs').then(async (response) => {
      const body = await response.json()
      if (!response.ok) throw new Error(body.error || 'بارگذاری باشگاه‌ها انجام نشد.')
      const manageable = body.canManageAll ? body.clubs : body.clubs.filter((item: Club) => item.membership?.status === 'ACTIVE' && item.membership.role !== 'MEMBER')
      if (active) {
        setClubs(manageable)
        setClubId((current) => manageable.some((item: Club) => item.id === current) ? current : manageable[0]?.id || '')
      }
    }).catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'خطا در دریافت باشگاه‌ها') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!clubId) return
    let active = true
    Promise.all([
      fetch(`/api/clubs/${clubId}/members`).then(async (response) => {
        const body = await response.json()
        if (!response.ok) throw new Error(body.error || 'دریافت اعضا انجام نشد.')
        return body
      }),
      fetch(`/api/clubs/${clubId}/activities`).then(async (response) => {
        const body = await response.json()
        if (!response.ok) throw new Error(body.error || 'دریافت فعالیت‌ها انجام نشد.')
        return body
      }),
    ]).then(([memberBody, activityBody]) => {
      if (!active) return
      setClub(memberBody.club)
      setForm(toForm(memberBody.club))
      setMembers(memberBody.members)
      setCanDelegate(memberBody.canDelegate)
      setActivities(activityBody.activities)
    }).catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'خطا در دریافت اطلاعات باشگاه') })
    return () => { active = false }
  }, [clubId])

  async function updateMembership(memberId: string, change: { status?: 'ACTIVE' | 'INACTIVE'; role?: 'MEMBER' | 'MANAGER' | 'OWNER' }) {
    setError(''); setSuccess('')
    const response = await privilegedRequest(`/api/clubs/${clubId}/members/${memberId}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(change) })
    const body = await response.json().catch(() => ({}))
    if (!response.ok) return setError(body.error || 'به‌روزرسانی عضو انجام نشد.')
    setSuccess(change.role ? 'اختیار باشگاه به‌روزرسانی شد.' : change.status === 'ACTIVE' ? 'درخواست عضویت تأیید شد.' : 'عضویت غیرفعال شد.')
    const refreshed = await fetch(`/api/clubs/${clubId}/members`).then((result) => result.json())
    setMembers(refreshed.members); setCanDelegate(refreshed.canDelegate)
  }

  async function saveInfo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!form) return
    setSavingInfo(true); setError(''); setSuccess('')
    const response = await privilegedRequest(`/api/clubs/${clubId}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: form.name,
        summary: form.summary,
        description: form.description,
        category: form.category,
        meetingDay: form.meetingDay,
        capacity: form.capacity.trim() ? Number(form.capacity) : null,
        status: form.status,
      }),
    })
    const body = await response.json().catch(() => ({}))
    setSavingInfo(false)
    if (!response.ok) return setError(body.error || 'ذخیرهٔ اطلاعات باشگاه انجام نشد.')
    setClub(body.club); setForm(toForm(body.club))
    setClubs((items) => items.map((item) => item.id === body.club.id ? { ...item, name: body.club.name } : item))
    setSuccess('اطلاعات باشگاه ذخیره شد.')
  }

  async function deleteActivity(activityId: string) {
    if (!window.confirm('این فعالیت حذف شود؟')) return
    setError(''); setSuccess('')
    const response = await fetch(`/api/clubs/${clubId}/activities/${activityId}`, { method: 'DELETE' })
    const body = await response.json().catch(() => ({}))
    if (!response.ok) return setError(body.error || 'حذف فعالیت انجام نشد.')
    setActivities((items) => items.filter((item) => item.id !== activityId))
    setSuccess('فعالیت حذف شد.')
  }

  async function addActivity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!activityText.trim()) return
    setSavingActivity(true); setError(''); setSuccess('')
    const response = await privilegedRequest(`/api/clubs/${clubId}/activities`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ content: activityText }),
    })
    const body = await response.json().catch(() => ({}))
    setSavingActivity(false)
    if (!response.ok) return setError(body.error || 'ثبت فعالیت انجام نشد.')
    setActivities((items) => [body.activity, ...items])
    setActivityText('')
    setSuccess('فعالیت جدید ثبت شد.')
  }

  if (loading) return <p className="p-6 text-sm text-muted-foreground">در حال بارگذاری پنل باشگاه…</p>
  return <div className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6">
    <header className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-semibold">پنل باشگاه</h1><p className="mt-2 text-sm leading-7 text-muted-foreground">اطلاعات باشگاه را ویرایش کنید، فعالیت ثبت کنید و عضویت اعضا را مدیریت کنید.</p></div><Link className="text-sm text-primary underline" href="/dashboard/clubs">بازگشت به باشگاه‌ها</Link></header>
    {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}{success && <Alert><AlertDescription>{success}</AlertDescription></Alert>}
    {!clubs.length ? <Card><CardContent className="space-y-3 p-6 text-sm"><p>باشگاهی برای مدیریت در دسترس شما نیست.</p><p className="text-muted-foreground">این صفحه برای راهبر اپ و مالک یا مدیر باشگاه است. اگر راهبر هستید، با حساب راهبر وارد شوید. در غیر این صورت مدیر مجموعه باید نقش مدیریت باشگاه را برای شما فعال کند.</p></CardContent></Card> : <>
      <div className="flex flex-wrap items-center gap-2 text-sm"><span className="text-muted-foreground">باشگاه‌ها:</span>{clubs.map((item) => <button key={item.id} type="button" onClick={() => setClubId(item.id)} className={`inline-flex h-9 items-center rounded-md border px-3 ${item.id === clubId ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted'}`}>{item.name}</button>)}</div>
      {club && form && <>
        <Card><CardHeader><CardTitle className="flex flex-wrap justify-between gap-2 text-base"><span>{club.name}</span><span className="text-sm font-normal text-muted-foreground">{members.filter((member) => member.status === 'ACTIVE').length}{club.capacity ? ` از ${club.capacity}` : ''} عضو فعال</span></CardTitle></CardHeader><CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2 text-sm"><Link className="inline-flex h-9 items-center rounded-md bg-muted px-3" href={`/dashboard/clubs/${club.slug}`}>مشاهدهٔ صفحهٔ باشگاه</Link><span className="inline-flex h-9 items-center rounded-md border px-3 text-muted-foreground">{clubStatusLabel[club.status] ?? club.status}</span>{members.some((member) => member.status === 'REQUESTED') && <span className="inline-flex h-9 items-center rounded-md bg-amber-500/10 px-3 text-amber-700">{members.filter((member) => member.status === 'REQUESTED').length} درخواست در انتظار</span>}</div>
          {members.map((member) => <div key={member.id} className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between"><div className="space-y-1 text-sm"><p className="font-medium">{member.user.name}</p><p className="text-muted-foreground">{statusLabel[member.status]} · {roleLabel[member.role]}</p></div><div className="flex flex-wrap gap-2">{member.status === 'REQUESTED' && <><Button size="sm" variant="primary" onClick={() => updateMembership(member.id, { status: 'ACTIVE' })}>پذیرش عضو</Button><Button size="sm" variant="outline" onClick={() => updateMembership(member.id, { status: 'INACTIVE' })}>رد درخواست</Button></>}{member.status === 'ACTIVE' && member.role === 'MEMBER' && <Button size="sm" variant="outline" onClick={() => updateMembership(member.id, { status: 'INACTIVE' })}>غیرفعال‌کردن عضویت</Button>}{member.status === 'INACTIVE' && <Button size="sm" variant="outline" onClick={() => updateMembership(member.id, { status: 'ACTIVE' })}>فعال‌سازی دوباره</Button>}{canDelegate && member.status === 'ACTIVE' && member.role === 'MEMBER' && <Button size="sm" variant="outline" onClick={() => updateMembership(member.id, { role: 'MANAGER' })}>واگذاری مدیریت</Button>}{canDelegate && member.status === 'ACTIVE' && member.role === 'MANAGER' && <Button size="sm" variant="outline" onClick={() => updateMembership(member.id, { role: 'MEMBER' })}>لغو مدیریت</Button>}{canDelegate && member.status === 'ACTIVE' && member.role !== 'OWNER' && <Button size="sm" variant="outline" onClick={() => window.confirm(`مالکیت باشگاه به ${member.user.name} واگذار شود؟`) && updateMembership(member.id, { role: 'OWNER' })}>واگذاری مالکیت</Button>}</div></div>)}
          {!members.length && <p className="text-sm text-muted-foreground">هنوز درخواستی برای عضویت ثبت نشده است.</p>}
        </CardContent></Card>

        <Card><CardHeader><CardTitle className="text-base">اطلاعات باشگاه</CardTitle></CardHeader><CardContent><form onSubmit={saveInfo} className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1 text-sm">نام باشگاه<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} minLength={2} maxLength={100} required className="h-10 w-full rounded-md border bg-background px-3" /></label>
          <label className="space-y-1 text-sm">دسته‌بندی<input value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} minLength={2} maxLength={50} required className="h-10 w-full rounded-md border bg-background px-3" /></label>
          <label className="space-y-1 text-sm">زمان گردهمایی<input value={form.meetingDay} onChange={(event) => setForm({ ...form, meetingDay: event.target.value })} maxLength={100} className="h-10 w-full rounded-md border bg-background px-3" placeholder="پنجشنبه‌ها، ساعت ۱۸" /></label>
          <label className="space-y-1 text-sm">ظرفیت (خالی = بدون محدودیت)<input value={form.capacity} onChange={(event) => setForm({ ...form, capacity: event.target.value })} type="number" min="1" max="5000" className="h-10 w-full rounded-md border bg-background px-3" /></label>
          <label className="space-y-1 text-sm">وضعیت باشگاه<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} className="h-10 w-full rounded-md border bg-background px-3"><option value="OPEN">باز برای عضویت</option><option value="FULL">تکمیل ظرفیت</option><option value="CLOSED">بسته</option></select></label>
          <label className="space-y-1 text-sm sm:col-span-2">خلاصه<input value={form.summary} onChange={(event) => setForm({ ...form, summary: event.target.value })} minLength={10} maxLength={300} required className="h-10 w-full rounded-md border bg-background px-3" /></label>
          <label className="space-y-1 text-sm sm:col-span-2">بیوگرافی و توضیحات<textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} maxLength={3000} rows={4} className="w-full rounded-md border bg-background p-3" /></label>
          <div className="sm:col-span-2"><Button variant="primary" disabled={savingInfo}>{savingInfo ? 'در حال ذخیره…' : 'ذخیرهٔ اطلاعات'}</Button></div>
        </form></CardContent></Card>

        <Card><CardHeader><CardTitle className="text-base">فعالیت‌های باشگاه</CardTitle></CardHeader><CardContent className="space-y-4">
          <form onSubmit={addActivity} className="space-y-2"><label className="block space-y-1 text-sm">فعالیت جدید<textarea value={activityText} onChange={(event) => setActivityText(event.target.value)} maxLength={2000} rows={3} required className="w-full rounded-md border bg-background p-3" placeholder="اردوی شبی در مسجد برگزار شد…" /></label><Button variant="primary" size="sm" disabled={savingActivity || !activityText.trim()}>{savingActivity ? 'در حال ثبت…' : 'ثبت فعالیت'}</Button></form>
          {activities.length ? <ul className="space-y-3">{activities.map((activity) => <li key={activity.id} className="rounded-xl border p-4"><p className="text-sm leading-7">{activity.content}</p><div className="mt-2 flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-muted-foreground">{activity.author?.name || 'مدیر باشگاه'} · {faDate(activity.createdAt)}{activity.status !== 'PUBLISHED' ? ' · منتشرنشده' : ''}</p><Button size="sm" variant="outline" onClick={() => deleteActivity(activity.id)}>حذف فعالیت</Button></div></li>)}</ul> : <p className="text-sm text-muted-foreground">هنوز فعالیتی برای این باشگاه ثبت نشده است.</p>}
        </CardContent></Card>
      </>}
    </>}
  </div>
}
