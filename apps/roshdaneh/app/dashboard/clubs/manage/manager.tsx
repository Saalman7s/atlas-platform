'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Alert, AlertDescription, Button, Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'

type Club = { id: string; name: string; membership: { role: string; status: string } | null }
type Member = { id: string; role: string; status: string; joinedAt: string; user: { id: string; name: string } }
type ClubDetails = { id: string; name: string; capacity: number | null; status: string }
const statusLabel: Record<string, string> = { REQUESTED: 'در انتظار بررسی', ACTIVE: 'عضو فعال', INACTIVE: 'غیرفعال' }
const roleLabel: Record<string, string> = { MEMBER: 'عضو', MANAGER: 'مدیر', OWNER: 'مالک' }

export default function ClubManager({ initialClubId }: { initialClubId: string }) {
  const [clubs, setClubs] = useState<Club[]>([])
  const [clubId, setClubId] = useState(initialClubId)
  const [club, setClub] = useState<ClubDetails | null>(null)
  const [members, setMembers] = useState<Member[]>([])
  const [canDelegate, setCanDelegate] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let active = true
    fetch('/api/clubs').then(async (response) => {
      const body = await response.json()
      if (!response.ok) throw new Error(body.error || 'بارگذاری باشگاه‌ها انجام نشد.')
      const manageable = body.canCreate ? body.clubs : body.clubs.filter((item: Club) => item.membership?.status === 'ACTIVE' && item.membership.role !== 'MEMBER')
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
    fetch(`/api/clubs/${clubId}/members`).then(async (response) => {
      const body = await response.json()
      if (!response.ok) throw new Error(body.error || 'دریافت اعضا انجام نشد.')
      if (active) { setClub(body.club); setMembers(body.members); setCanDelegate(body.canDelegate) }
    }).catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'خطا در دریافت اعضا') })
    return () => { active = false }
  }, [clubId])

  async function updateMembership(memberId: string, change: { status?: 'ACTIVE' | 'INACTIVE'; role?: 'MEMBER' | 'MANAGER' | 'OWNER' }) {
    setError(''); setSuccess('')
    const response = await fetch(`/api/clubs/${clubId}/members/${memberId}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(change) })
    const body = await response.json().catch(() => ({}))
    if (!response.ok) return setError(body.error || 'به‌روزرسانی عضو انجام نشد.')
    setSuccess(change.role ? 'اختیار باشگاه به‌روزرسانی شد.' : change.status === 'ACTIVE' ? 'درخواست عضویت تأیید شد.' : 'عضویت غیرفعال شد.')
    const refreshed = await fetch(`/api/clubs/${clubId}/members`).then((result) => result.json())
    setMembers(refreshed.members); setCanDelegate(refreshed.canDelegate)
  }

  if (loading) return <p className="p-6 text-sm text-muted-foreground">در حال بارگذاری پنل باشگاه…</p>
  return <div className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6">
    <header className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-semibold">پنل باشگاه</h1><p className="mt-2 text-sm leading-7 text-muted-foreground">درخواست‌های عضویت را بررسی کنید و فهرست اعضای باشگاه خود را مدیریت کنید.</p></div><Link className="text-sm text-primary underline" href="/dashboard/clubs">بازگشت به باشگاه‌ها</Link></header>
    {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}{success && <Alert><AlertDescription>{success}</AlertDescription></Alert>}
    {!clubs.length ? <Card><CardContent className="space-y-3 p-6 text-sm"><p>باشگاهی برای مدیریت در دسترس شما نیست.</p><p className="text-muted-foreground">مدیر مجموعه می‌تواند باشگاه بسازد؛ مالک یا مدیر هر باشگاه از همین صفحه درخواست‌ها را بررسی می‌کند.</p></CardContent></Card> : <>
      <label className="block max-w-md space-y-1 text-sm">باشگاه<select value={clubId} onChange={(event) => setClubId(event.target.value)} className="h-10 w-full rounded-md border bg-background px-3">{clubs.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      {club && <Card><CardHeader><CardTitle className="flex flex-wrap justify-between gap-2 text-base"><span>{club.name}</span><span className="text-sm font-normal text-muted-foreground">{members.filter((member) => member.status === 'ACTIVE').length}{club.capacity ? ` از ${club.capacity}` : ''} عضو فعال</span></CardTitle></CardHeader><CardContent className="space-y-3">
        {members.map((member) => <div key={member.id} className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between"><div className="space-y-1 text-sm"><p className="font-medium">{member.user.name}</p><p className="text-muted-foreground">{statusLabel[member.status]} · {roleLabel[member.role]}</p></div><div className="flex flex-wrap gap-2">{member.status === 'REQUESTED' && <><Button size="sm" variant="primary" onClick={() => updateMembership(member.id, { status: 'ACTIVE' })}>پذیرش عضو</Button><Button size="sm" variant="outline" onClick={() => updateMembership(member.id, { status: 'INACTIVE' })}>رد درخواست</Button></>}{member.status === 'ACTIVE' && member.role === 'MEMBER' && <Button size="sm" variant="outline" onClick={() => updateMembership(member.id, { status: 'INACTIVE' })}>غیرفعال‌کردن عضویت</Button>}{canDelegate && member.status === 'ACTIVE' && member.role === 'MEMBER' && <Button size="sm" variant="outline" onClick={() => updateMembership(member.id, { role: 'MANAGER' })}>واگذاری مدیریت</Button>}{canDelegate && member.status === 'ACTIVE' && member.role === 'MANAGER' && <Button size="sm" variant="outline" onClick={() => updateMembership(member.id, { role: 'MEMBER' })}>لغو مدیریت</Button>}{canDelegate && member.status === 'ACTIVE' && member.role !== 'OWNER' && <Button size="sm" variant="outline" onClick={() => window.confirm(`مالکیت باشگاه به ${member.user.name} واگذار شود؟`) && updateMembership(member.id, { role: 'OWNER' })}>واگذاری مالکیت</Button>}</div></div>)}
        {!members.length && <p className="text-sm text-muted-foreground">هنوز درخواستی برای عضویت ثبت نشده است.</p>}
      </CardContent></Card>}
    </>}
  </div>
}
