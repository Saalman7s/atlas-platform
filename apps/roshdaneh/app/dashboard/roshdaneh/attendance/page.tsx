'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useGovernanceNavigation } from '@/components/roshdaneh/governance-navigation'
import { useReauthRequest } from '@/app/reauth-provider'
import Link from 'next/link'
import { Alert, AlertDescription, Button, Card, CardContent } from '@atlas/ui'
import { CalendarDays, Check, ChevronLeft, Clock3, Loader2, RefreshCw, Users, X } from 'lucide-react'

type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED'
type RosterMember = { id: string; role: string; user: { id: string; name: string } }
type Club = { id: string; name: string; lateThresholdMinutes?: number | null; canAssignMemberRoles: boolean; members: RosterMember[] }
type AttendanceRecord = { id: string; membershipId: string; status: AttendanceStatus; lateMinutes: number | null; arrivalTime?: string | null; note: string | null; membership: { user: { name: string } } }
type Session = { id: string; clubId: string; title: string; sessionDate: string; startTime?: string | null; version?: number; createdAt: string; club: { name: string }; createdBy: { id: string; name: string }; records: AttendanceRecord[] }
type ApiData = { clubs: Club[]; sessions: Session[]; canCreateClub?: boolean; error?: string }
type ApiError = { error?: string }

const labels: Record<AttendanceStatus, string> = { PRESENT: 'حاضر', ABSENT: 'غایب', LATE: 'با تأخیر', EXCUSED: 'موجه' }
const today = () => {
  const date = new Date()
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
  return date.toISOString().slice(0, 10)
}
const faDate = (value: string) => new Date(value).toLocaleDateString('fa-IR', { dateStyle: 'long', timeZone: 'UTC' })

export default function AttendancePage() {
  const privilegedRequest = useReauthRequest()
  const capabilities = useGovernanceNavigation()
  const [clubs, setClubs] = useState<Club[]>([])
  const [sessions, setSessions] = useState<Session[]>([])
  const [clubId, setClubId] = useState('')
  const [title, setTitle] = useState('جلسهٔ آموزشی')
  const [sessionDate, setSessionDate] = useState(today)
  const [startTime, setStartTime] = useState('')
  const [marks, setMarks] = useState<Record<string, AttendanceStatus>>({})
  const [lateMinutes, setLateMinutes] = useState<Record<string, number>>({})
  const [arrivalTimes, setArrivalTimes] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [pendingClubs, setPendingClubs] = useState<{ id: string; name: string }[]>([])
  const [exportFrom, setExportFrom] = useState('')
  const [exportTo, setExportTo] = useState('')
  const [exporting, setExporting] = useState(false)
  type Excuse = { id: string; status: string; reason: string; createdAt: string; membership: { user: { name: string } }; session?: { title: string; sessionDate: string } | null }
  const [excuses, setExcuses] = useState<Excuse[]>([])
  const [selectedExcuses, setSelectedExcuses] = useState<Set<string>>(new Set())
  const [excuseLoading, setExcuseLoading] = useState(false)
  const [excuseReason, setExcuseReason] = useState('')
  const [excuseMembershipId, setExcuseMembershipId] = useState('')
  const [excuseSubmitting, setExcuseSubmitting] = useState(false)
  const [overdue, setOverdue] = useState<{ id: string; membership: { user: { name: string } }; createdAt: string }[]>([])
  const [reportRows, setReportRows] = useState<{ membershipId: string; name: string; clubName: string; total: number; present: number; absent: number; late: number; excused: number; rate: number }[]>([])
  const [reportLoading, setReportLoading] = useState(false)
  const [editing, setEditing] = useState<Session | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editDate, setEditDate] = useState('')
  const [editStartTime, setEditStartTime] = useState('')
  const [editMarks, setEditMarks] = useState<Record<string, AttendanceStatus>>({})
  const [editLate, setEditLate] = useState<Record<string, number>>({})
  const [editArrival, setEditArrival] = useState<Record<string, string>>({})
  const [savingEdit, setSavingEdit] = useState(false)

  const [newClubName, setNewClubName] = useState('')
  const [creatingClub, setCreatingClub] = useState(false)
  const [canCreateClub, setCanCreateClub] = useState(false)
  const [newMemberPhone, setNewMemberPhone] = useState('')
  const [addingMember, setAddingMember] = useState(false)
  const [memberBusy, setMemberBusy] = useState<string | null>(null)

  async function createClub() {
    if (!newClubName.trim()) return
    setCreatingClub(true); setError(''); setNotice('')
    try {
      const res = await privilegedRequest('/api/attendance/clubs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: newClubName.trim() }) })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error((body as { error?: string }).error || 'ایجاد باشگاه انجام نشد.')
      setNotice('باشگاه جدید ایجاد شد.')
      setNewClubName('')
      await load()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'ایجاد باشگاه انجام نشد.')
    } finally {
      setCreatingClub(false)
    }
  }

  async function addMember() {
    if (!clubId || !newMemberPhone.trim()) return
    setAddingMember(true); setError(''); setNotice('')
    try {
      const res = await privilegedRequest(`/api/attendance/clubs/${clubId}/members`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone: newMemberPhone.trim() }) })
      const body = await res.json().catch(() => ({})) as { error?: string; member?: { user?: { name?: string } } }
      if (!res.ok) throw new Error(body.error || 'افزودن عضو انجام نشد.')
      setNotice(`عضو «${body.member?.user?.name ?? ''}» به باشگاه افزوده شد.`)
      setNewMemberPhone('')
      await load()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'افزودن عضو انجام نشد.')
    } finally {
      setAddingMember(false)
    }
  }

  async function changeMemberRole(memberId: string, role: string) {
    if (!clubId) return
    setMemberBusy(memberId); setError(''); setNotice('')
    try {
      const res = await privilegedRequest(`/api/attendance/clubs/${clubId}/members/${memberId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role }) })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error((body as { error?: string }).error || 'تغییر نقش انجام نشد.')
      setNotice('نقش عضو تغییر کرد.')
      await load()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'تغییر نقش انجام نشد.')
      await load()
    } finally {
      setMemberBusy(null)
    }
  }

  async function removeMember(memberId: string, name: string) {
    if (!clubId || !window.confirm(`حذف «${name}» از باشگاه؟`)) return
    setMemberBusy(memberId); setError(''); setNotice('')
    try {
      const res = await privilegedRequest(`/api/attendance/clubs/${clubId}/members/${memberId}`, { method: 'DELETE' })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error((body as { error?: string }).error || 'حذف عضو انجام نشد.')
      setNotice(`عضو «${name}» از باشگاه حذف شد.`)
      await load()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'حذف عضو انجام نشد.')
    } finally {
      setMemberBusy(null)
    }
  }

  async function loadReport() {
    setReportLoading(true)
    try { const params = new URLSearchParams({ months: '3' }); if (clubId) params.set('clubId', clubId); const res = await fetch(`/api/attendance/report?${params}`); if (res.ok) { const b = await res.json(); setReportRows(b.rows ?? []) } } catch {}
    finally { setReportLoading(false) }
  }

  function printReport() {
    const w = window.open('', '_blank')
    if (!w) return
    w.opener = null
    const document = w.document
    document.write(`<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>گزارش حضور</title><style>body{font-family:sans-serif;padding:20px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #ccc;padding:6px;text-align:center}th{background:#eee}</style></head><body><h1>گزارش حضور ۳ ماهه</h1><table><thead><tr><th>نام</th><th>باشگاه</th><th>کل</th><th>حاضر</th><th>غایب</th><th>تأخیر</th><th>موجه</th><th>درصد</th></tr></thead><tbody></tbody></table></body></html>`)
    document.close()
    const table = document.querySelector('tbody')
    if (!table) return
    for (const row of reportRows) {
      const target = table.insertRow()
      for (const value of [row.name, row.clubName, row.total, row.present, row.absent, row.late, row.excused, `${row.rate}%`]) {
        target.insertCell().textContent = String(value)
      }
    }
    w.print()
  }

  async function exportCsv() {
    setExporting(true)
    try {
      const params = new URLSearchParams()
      if (clubId) params.set('clubId', clubId)
      if (exportFrom) params.set('from', exportFrom)
      if (exportTo) params.set('to', exportTo)
      const res = await fetch(`/api/attendance/export?${params.toString()}`)
      if (!res.ok) { const b = await res.json().catch(() => ({})); throw new Error((b as { error?: string }).error || 'خروجی انجام نشد.') }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `attendance-${clubId || 'all'}.csv`
      document.body.appendChild(a); a.click(); a.remove()
      URL.revokeObjectURL(url)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'خروجی انجام نشد.')
    } finally {
      setExporting(false)
    }
  }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/attendance', { cache: 'no-store' })
      const body = await response.json() as ApiData
      if (!response.ok) throw new Error(body.error || 'دریافت فهرست‌ها ممکن نشد.')
      setClubs(body.clubs)
      setSessions(body.sessions)
      setCanCreateClub(Boolean(body.canCreateClub))
      fetch('/api/attendance/pending').then((r) => r.json()).then((d) => setPendingClubs(d.pending ?? [])).catch(() => {})
      setClubId((current) => body.clubs.some((club) => club.id === current) ? current : body.clubs[0]?.id || '')
      setError('')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'ارتباط با سامانه برقرار نشد.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { const task = window.setTimeout(() => { void load() }, 0); return () => window.clearTimeout(task) }, [load])
  useEffect(() => {
    const drain = () => { if (navigator.serviceWorker?.controller) navigator.serviceWorker.controller.postMessage('drain-attendance') }
    window.addEventListener('online', drain)
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready.then((reg) => { const sync = (reg as { sync?: { register: (tag: string) => Promise<void> } }).sync; sync?.register('attendance-sync').catch(() => {}) }).catch(() => {})
      const onMsg = (e: MessageEvent) => {
        if (e.data && e.data.type === 'attendance-conflict') {
          setError('یکی از جلسات آفلاین با نسخهٔ سرور تعارض داشت و جایگزین نشد. صفحه را تازه‌سازی کنید.')
          void load()
        }
      }
      navigator.serviceWorker.addEventListener('message', onMsg)
      return () => { window.removeEventListener('online', drain); navigator.serviceWorker.removeEventListener('message', onMsg) }
    }
    return () => window.removeEventListener('online', drain)
  }, [load])

  useEffect(() => {
    const controller = new AbortController()
    void fetch('/api/attendance/excuse-requests/overdue', { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) return
        const body = await response.json()
        if (!controller.signal.aborted) setOverdue(body.requests ?? [])
      })
      .catch(() => {})
    return () => controller.abort()
  }, [])

  async function loadExcuses(cid: string, signal?: AbortSignal) {
    if (!cid) return
    setExcuseLoading(true)
    try {
      const res = await fetch(`/api/attendance/excuse-requests?clubId=${cid}`, { signal })
      if (res.ok) {
        const body = await res.json()
        if (!signal?.aborted) setExcuses(body.requests ?? [])
      }
    } catch {} finally {
      if (!signal?.aborted) setExcuseLoading(false)
    }
  }
  useEffect(() => {
    if (!clubId) return
    const controller = new AbortController()
    const task = window.setTimeout(() => { void loadExcuses(clubId, controller.signal) }, 0)
    return () => {
      window.clearTimeout(task)
      controller.abort()
    }
  }, [clubId])

  async function reviewExcuse(id: string, action: 'approve' | 'reject') {
    try {
      const res = await privilegedRequest(`/api/attendance/excuse-requests/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action }) })
      if (!res.ok) { const b = await res.json().catch(() => ({})); throw new Error((b as { error?: string }).error || 'بررسی انجام نشد.') }
      setNotice(action === 'approve' ? 'درخواست عذر تأیید شد.' : 'درخواست عذر رد شد.')
      await loadExcuses(clubId)
      await load()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'بررسی انجام نشد.')
    }
  }

  async function bulkReviewExcuses(action: 'approve' | 'reject') {
    const ids = [...selectedExcuses]
    if (!ids.length) return
    try {
      const res = await privilegedRequest('/api/attendance/excuse-requests/bulk', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids, action }) })
      const b = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error((b as { error?: string }).error || 'بررسی انجام نشد.')
      setNotice(`${b.updated ?? ids.length} درخواست ${action === 'approve' ? 'تأیید' : 'رد'} شد.`)
      setSelectedExcuses(new Set())
      await loadExcuses(clubId)
      await load()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'بررسی انجام نشد.')
    }
  }

  async function submitExcuse() {
    if (!clubId || !excuseMembershipId || !excuseReason.trim()) { setError('باشگاه، عضو و دلیل را وارد کنید.'); return }
    setExcuseSubmitting(true)
    try {
      const res = await privilegedRequest('/api/attendance/excuse-requests', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ clubId, membershipId: excuseMembershipId, reason: excuseReason.trim() }) })
      if (!res.ok) { const b = await res.json().catch(() => ({})); throw new Error((b as { error?: string }).error || 'ثبت درخواست انجام نشد.') }
      setNotice('درخواست عذر ثبت شد.')
      setExcuseReason(''); setExcuseMembershipId('')
      await loadExcuses(clubId)
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'ثبت درخواست انجام نشد.') }
    finally { setExcuseSubmitting(false) }
  }

  const club = clubs.find((item) => item.id === clubId)
  const roster = club?.members ?? []
  const editClub = editing ? clubs.find((c) => c.id === editing.clubId) : null
  const editRoster = editClub?.members ?? []
  const existingSessions = useMemo(() => sessions.filter((session) => session.clubId === clubId), [sessions, clubId])

  function buildRecords(items: RosterMember[], marksMap: Record<string, AttendanceStatus>, lateMap: Record<string, number>, arrivalMap: Record<string, string>) {
    return items.map((m) => ({
      membershipId: m.id,
      status: marksMap[m.id],
      lateMinutes: marksMap[m.id] === 'LATE' ? (lateMap[m.id] || (club?.lateThresholdMinutes ?? 15)) : null,
      arrivalTime: marksMap[m.id] === 'LATE' ? (arrivalMap[m.id] || undefined) : undefined,
    }))
  }

  function setStatus(memberId: string, status: AttendanceStatus) {
    setMarks((current) => ({ ...current, [memberId]: status }))
    if (status !== 'LATE') setLateMinutes((current) => { const next = { ...current }; delete next[memberId]; return next })
  }

  function openEdit(session: Session) {
    setEditing(session)
    setEditTitle(session.title)
    setEditDate(session.sessionDate.slice(0, 10))
    setEditStartTime(session.startTime || '')
    const marks: Record<string, AttendanceStatus> = {}
    const late: Record<string, number> = {}
    const arrival: Record<string, string> = {}
    for (const r of session.records) {
      marks[r.membershipId] = r.status as AttendanceStatus
      if (r.lateMinutes) late[r.membershipId] = r.lateMinutes
      if (r.arrivalTime) arrival[r.membershipId] = r.arrivalTime
    }
    setEditMarks(marks)
    setEditLate(late)
    setEditArrival(arrival)
  }

  async function submitEdit() {
    if (!editing) return
    if (editRoster.some((m) => !editMarks[m.id])) { setError('وضعیت همهٔ اعضا را مشخص کنید.'); return }
    setSavingEdit(true); setError(''); setNotice('')
    try {
      const res = await privilegedRequest(`/api/attendance/sessions/${editing.id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editTitle, sessionDate: editDate, startTime: editStartTime || undefined, version: editing.version,
          records: buildRecords(editRoster, editMarks, editLate, editArrival),
        }),
      })
      const body = await res.json().catch(() => ({}))
      if (res.status === 409) { setError(body.error || 'تعارض: جلسه تغییر یافته است. تازه‌سازی کنید.'); setEditing(null); await load(); return }
      if (!res.ok) throw new Error(body.error || 'ویرایش انجام نشد.')
      setNotice('جلسه به‌روزرسانی شد.')
      setEditing(null)
      await load()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'ویرایش انجام نشد.')
    } finally {
      setSavingEdit(false)
    }
  }

  async function submit() {
    if (!club || !roster.length) return
    if (roster.some((member) => !marks[member.id])) {
      setError('وضعیت همهٔ اعضای فعال را مشخص کنید.')
      return
    }
    setSaving(true); setError(''); setNotice('')
    try {
      const response = await privilegedRequest('/api/attendance', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clubId, title, sessionDate, startTime: startTime || undefined,
          records: buildRecords(roster, marks, lateMinutes, arrivalTimes),
        }),
      })
      const body = await response.json() as ApiError & { queued?: boolean; offline?: boolean }
      if (body.queued || body.offline) { setNotice('اتصال قطع است؛ ثبت در صف ذخیره شد و پس از اتصال ارسال می‌شود.'); setMarks({}); setLateMinutes({}); setArrivalTimes({}); if ('serviceWorker' in navigator) { navigator.serviceWorker.ready.then((reg) => { const sync = (reg as { sync?: { register: (tag: string) => Promise<void> } }).sync; sync?.register('attendance-sync').catch(() => {}) }).catch(() => {}) } return }
      if (!response.ok) throw new Error(body.error || 'ثبت حضور و غیاب انجام نشد.')
      setNotice('حضور و غیاب در سامانه ثبت شد.')
      setMarks({}); setLateMinutes({}); setArrivalTimes({})
      await load()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'ثبت حضور و غیاب انجام نشد.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5 p-4 md:p-6" dir="rtl">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3"><Link href="/dashboard/roshdaneh" aria-label="بازگشت" className="text-muted-foreground"><ChevronLeft className="size-5" /></Link><div><h1 className="text-xl font-black">حضور و غیاب باشگاه</h1><p className="text-sm text-muted-foreground">ثبت ماندگار برای اعضای فعال باشگاه</p></div></div>
        <Button size="sm" variant="outline" disabled={loading} onClick={() => void load()}><RefreshCw className="ml-1 size-4" />تازه‌سازی</Button>
        {capabilities?.lists && <Link href="/dashboard/roshdaneh/attendance/lists" className="text-sm text-primary underline">فهرست‌های مستقل</Link>}
        <Link href="/dashboard/roshdaneh/attendance/analytics" className="text-sm text-primary underline">تحلیل</Link>
        <Link href="/dashboard/roshdaneh/attendance/me" className="text-sm text-primary underline">حضور من</Link>
        {capabilities?.guardian && <Link href="/dashboard/roshdaneh/attendance/children" className="text-sm text-primary underline">داشبورد سرپرست</Link>}
        {(canCreateClub || club) && <Link href="/dashboard/roshdaneh/attendance/audit" className="text-sm text-primary underline">گزارش تغییرات</Link>}
      </header>

      {canCreateClub && <Card><CardContent className="flex flex-wrap items-end gap-3 p-4"><label className="min-w-[200px] flex-1 space-y-1 text-sm">نام باشگاه جدید<input value={newClubName} onChange={(e) => setNewClubName(e.target.value)} placeholder="مثلاً باشگاه رشد" className="h-10 w-full rounded-md border bg-background px-3" /></label><Button size="sm" disabled={creatingClub || !newClubName.trim()} onClick={() => void createClub()}>{creatingClub ? <Loader2 className="ml-2 size-4 animate-spin" /> : null}ایجاد باشگاه</Button></CardContent></Card>}
      {club && <Card><CardContent className="flex flex-wrap items-end gap-3 p-4"><label className="min-w-[200px] flex-1 space-y-1 text-sm">افزودن عضو به «{club.name}»<input type="tel" dir="ltr" value={newMemberPhone} onChange={(e) => setNewMemberPhone(e.target.value)} placeholder="09123456789" className="h-10 w-full rounded-md border bg-background px-3 text-left" /></label><Button size="sm" disabled={addingMember || !newMemberPhone.trim()} onClick={() => void addMember()}>{addingMember ? <Loader2 className="ml-2 size-4 animate-spin" /> : null}افزودن عضو</Button></CardContent></Card>}
      {club && <Card><CardContent className="space-y-3 p-4">
        <h2 className="font-bold">مدیریت اعضای «{club.name}»</h2>
        <ul className="space-y-2">
          {club.members.map((member) => <li key={member.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm">
            <span className="font-semibold">{member.user.name}</span>
            <div className="flex items-center gap-2">
              {club.canAssignMemberRoles
                ? <select aria-label={`نقش ${member.user.name}`} value={member.role} disabled={memberBusy === member.id} onChange={(event) => void changeMemberRole(member.id, event.target.value)} className="h-9 rounded-md border bg-background px-2">
                    <option value="MEMBER">عضو</option>
                    <option value="MANAGER">مدیر</option>
                    {(canCreateClub || member.role === 'OWNER') && <option value="OWNER">مالک</option>}
                  </select>
                : <span>{member.role === 'OWNER' ? 'مالک' : member.role === 'MANAGER' ? 'مدیر' : 'عضو'}</span>}
              {(club.canAssignMemberRoles || member.role === 'MEMBER') && <Button size="sm" variant="outline" disabled={memberBusy === member.id} onClick={() => void removeMember(member.id, member.user.name)}>
                {memberBusy === member.id ? <Loader2 className="size-4 animate-spin" /> : 'حذف'}
              </Button>}
            </div>
          </li>)}
        </ul>
      </CardContent></Card>}
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      {notice && <p role="status" className="rounded-lg bg-emerald-500/10 p-3 text-sm text-emerald-700">{notice}</p>}
      {pendingClubs.length > 0 && <div className="rounded-lg bg-amber-500/10 p-3 text-sm text-amber-700"><p className="font-bold">باشگاه‌های بدون ثبت امروز:</p><ul className="mt-1 list-disc pr-5">{pendingClubs.map((c) => <li key={c.id}>{c.name}</li>)}</ul></div>}
      {loading ? <div className="flex justify-center py-16"><Loader2 className="size-7 animate-spin text-primary" /></div> : !clubs.length ? (
        <Card><CardContent className="space-y-2 p-6 text-center"><Users className="mx-auto size-8 text-muted-foreground" /><p className="font-bold">باشگاهی برای ثبت حضور در دسترس نیست.</p><p className="text-sm text-muted-foreground">برای ثبت، باید مالک یا مدیر باشگاه باشید یا مدیر مجموعه دسترسی بدهد.</p><Link className="text-sm text-primary underline" href="/dashboard/clubs/manage">مدیریت باشگاه‌ها</Link></CardContent></Card>
      ) : (
        <>
          <Card><CardContent className="space-y-4 p-5">
            <h2 className="font-bold">جلسهٔ تازه</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="space-y-1 text-sm">باشگاه<select value={clubId} onChange={(event) => { setClubId(event.target.value); setExcuses([]); setSelectedExcuses(new Set()); setMarks({}); setLateMinutes({}) }} className="h-10 w-full rounded-md border bg-background px-3">{clubs.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
              <label className="space-y-1 text-sm">عنوان جلسه<input required minLength={2} maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} className="h-10 w-full rounded-md border bg-background px-3" /></label>
              <label className="space-y-1 text-sm">تاریخ جلسه<input required type="date" value={sessionDate} onChange={(event) => setSessionDate(event.target.value)} className="h-10 w-full rounded-md border bg-background px-3" /></label>
              <label className="space-y-1 text-sm">ساعت شروع جلسه (اختیاری)<input type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} className="h-10 w-full rounded-md border bg-background px-3" /></label>
            </div>
            {!roster.length ? <p className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">این باشگاه عضو فعال ندارد.</p> : <div className="space-y-2">
              {roster.map((member) => <div key={member.id} className="flex flex-col gap-3 rounded-xl border p-3 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1"><p className="font-semibold">{member.user.name}</p><p className="text-xs text-muted-foreground">{member.role === 'OWNER' ? 'مالک' : member.role === 'MANAGER' ? 'مدیر' : 'عضو'}</p></div>
                <div className="flex flex-wrap gap-2">{(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'] as const).map((status) => <button key={status} type="button" aria-pressed={marks[member.id] === status} onClick={() => setStatus(member.id, status)} className={`rounded-lg border px-3 py-1.5 text-sm transition ${marks[member.id] === status ? 'border-primary bg-primary/10 font-bold text-primary' : 'border-border text-muted-foreground hover:bg-muted'}`}>{labels[status]}</button>)}</div>
                {marks[member.id] === 'LATE' && <div className="flex flex-wrap items-center gap-2 text-sm"><label className="flex items-center gap-2"><Clock3 className="size-4 text-amber-600" /><select aria-label={`دقایق تأخیر ${member.user.name}`} value={lateMinutes[member.id] || (club?.lateThresholdMinutes ?? 15)} onChange={(event) => setLateMinutes((current) => ({ ...current, [member.id]: Number(event.target.value) }))} className="h-9 rounded-md border bg-background px-2">{[5, 10, 15, 20, 30, 45, 60, 90, 120].map((minutes) => <option key={minutes} value={minutes}>{minutes} دقیقه</option>)}</select></label><label className="flex items-center gap-2">زمان ورود<input type="time" value={arrivalTimes[member.id] || ''} onChange={(event) => setArrivalTimes((current) => ({ ...current, [member.id]: event.target.value }))} className="h-9 rounded-md border bg-background px-2" /></label></div>}
              </div>)}
              <div className="flex justify-end"><Button disabled={saving || roster.some((member) => !marks[member.id])} onClick={() => void submit()}>{saving ? <Loader2 className="ml-2 size-4 animate-spin" /> : <Check className="ml-2 size-4" />}ثبت نهایی حضور و غیاب</Button></div>
            </div>}
          </CardContent></Card>

          <Card><CardContent className="space-y-3 p-4"><div className="flex items-center justify-between"><h2 className="font-bold">درخواست‌های عذر</h2>{excuseLoading && <Loader2 className="size-4 animate-spin text-muted-foreground" />}</div>
            {selectedExcuses.size > 0 && <div className="flex gap-2"><Button size="sm" onClick={() => void bulkReviewExcuses('approve')}>تأیید دسته‌ای ({selectedExcuses.size})</Button><Button size="sm" variant="outline" onClick={() => void bulkReviewExcuses('reject')}>رد دسته‌ای</Button></div>}
            {!excuses.length ? <p className="text-sm text-muted-foreground">درخواستی ثبت نشده است.</p> : <ul className="space-y-2">{excuses.map((e) => <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm"><div className="flex items-center gap-2 min-w-0 flex-1"><input type="checkbox" disabled={e.status !== 'PENDING'} checked={selectedExcuses.has(e.id)} onChange={(ev) => { const next = new Set(selectedExcuses); if (ev.target.checked) next.add(e.id); else next.delete(e.id); setSelectedExcuses(next) }} /><div><p className="font-semibold">{e.membership.user.name}</p><p className="text-xs text-muted-foreground">{e.reason}{e.session ? ` · ${e.session.title}` : ''}</p><p className="text-xs text-muted-foreground">وضعیت: {e.status}</p></div></div>{e.status === 'PENDING' && <div className="flex gap-2"><Button size="sm" onClick={() => void reviewExcuse(e.id, 'approve')}>تأیید</Button><Button size="sm" variant="outline" onClick={() => void reviewExcuse(e.id, 'reject')}>رد</Button></div>}</li>)}</ul>}
          </CardContent></Card>

          <Card><CardContent className="space-y-3 p-4"><h2 className="font-bold">ثبت درخواست عذر (عضو)</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-sm">عضو<select value={excuseMembershipId} onChange={(e) => setExcuseMembershipId(e.target.value)} className="h-10 w-full rounded-md border bg-background px-3"><option value="">انتخاب عضو</option>{roster.map((m) => <option key={m.id} value={m.id}>{m.user.name}</option>)}</select></label>
              <label className="space-y-1 text-sm">دلیل<textarea value={excuseReason} onChange={(e) => setExcuseReason(e.target.value)} rows={2} className="w-full rounded-md border bg-background px-3 py-2" /></label>
            </div>
            <div className="flex justify-end"><Button size="sm" disabled={excuseSubmitting || !excuseMembershipId || !excuseReason.trim()} onClick={() => void submitExcuse()}>{excuseSubmitting ? <Loader2 className="ml-2 size-4 animate-spin" /> : null}ثبت درخواست</Button></div>
          </CardContent></Card>

          {overdue.length > 0 && <Card><CardContent className="space-y-2 p-4"><h2 className="font-bold">درخواست‌های عذر معوق ({overdue.length})</h2><ul className="space-y-1 text-sm">{overdue.map((r) => <li key={r.id} className="flex items-center justify-between gap-2"><span>{r.membership.user.name}</span><span className="text-xs text-muted-foreground">{new Date(r.createdAt).toLocaleDateString('fa-IR')}</span></li>)}</ul></CardContent></Card>}

          <Card><CardContent className="space-y-3 p-4"><div className="flex items-center justify-between"><h2 className="font-bold">گزارش ۳ ماهه</h2><div className="flex gap-2"><Button size="sm" variant="outline" disabled={reportLoading} onClick={() => void loadReport()}>{reportLoading ? <Loader2 className="size-4 animate-spin" /> : 'بارگذاری'}</Button><Button size="sm" variant="outline" disabled={!reportRows.length} onClick={() => printReport()}>چاپ (PDF)</Button></div></div>
            {!reportRows.length ? <p className="text-sm text-muted-foreground">گزارشی بارگذاری نشده است.</p> : <ul className="space-y-1 text-sm">{reportRows.map((r) => <li key={r.membershipId} className="flex items-center justify-between gap-2 border-b py-1 last:border-0"><span>{r.name} · {r.clubName}</span><span className="text-muted-foreground">{r.total} جلسه · {r.rate}% حضور</span></li>)}</ul>}
          </CardContent></Card>

          {editing && <Card><CardContent className="space-y-4 p-5"><h2 className="font-bold">ویرایش جلسه</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="space-y-1 text-sm">عنوان<input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className="h-10 w-full rounded-md border bg-background px-3" /></label>
              <label className="space-y-1 text-sm">تاریخ<input type="date" value={editDate} onChange={(e) => setEditDate(e.target.value)} className="h-10 w-full rounded-md border bg-background px-3" /></label>
              <label className="space-y-1 text-sm">ساعت شروع<input type="time" value={editStartTime} onChange={(e) => setEditStartTime(e.target.value)} className="h-10 w-full rounded-md border bg-background px-3" /></label>
            </div>
            <div className="space-y-2">
              {editRoster.map((m) => (
                <div key={m.id} className="flex flex-col gap-2 rounded-xl border p-3 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1"><p className="font-semibold">{m.user.name}</p></div>
                  <div className="flex flex-wrap gap-2">{(['PRESENT','ABSENT','LATE','EXCUSED'] as const).map((s) => <button key={s} type="button" aria-pressed={editMarks[m.id] === s} onClick={() => setEditMarks((c) => ({ ...c, [m.id]: s }))} className={`rounded-lg border px-3 py-1.5 text-sm ${editMarks[m.id] === s ? 'border-primary bg-primary/10 font-bold text-primary' : 'border-border text-muted-foreground'}`}>{labels[s]}</button>)}</div>
                  {editMarks[m.id] === 'LATE' && <div className="flex items-center gap-2 text-sm"><select value={editLate[m.id] || (club?.lateThresholdMinutes ?? 15)} onChange={(e) => setEditLate((c) => ({ ...c, [m.id]: Number(e.target.value) }))} className="h-9 rounded-md border bg-background px-2">{[5,10,15,20,30,45,60,90,120].map((mn) => <option key={mn} value={mn}>{mn} دقیقه</option>)}</select><input type="time" value={editArrival[m.id] || ''} onChange={(e) => setEditArrival((c) => ({ ...c, [m.id]: e.target.value }))} className="h-9 rounded-md border bg-background px-2" /></div>}
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setEditing(null)}>لغو</Button><Button disabled={savingEdit} onClick={() => void submitEdit()}>{savingEdit ? <Loader2 className="ml-2 size-4 animate-spin" /> : null}ذخیره</Button></div>
          </CardContent></Card>}
          <section className="space-y-3"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-bold">سوابق ثبت‌شده</h2><div className="flex flex-wrap items-center gap-2 text-sm"><input type="date" value={exportFrom} onChange={(e) => setExportFrom(e.target.value)} className="h-9 rounded-md border bg-background px-2" aria-label="از تاریخ" /><input type="date" value={exportTo} onChange={(e) => setExportTo(e.target.value)} className="h-9 rounded-md border bg-background px-2" aria-label="تا تاریخ" /><Button size="sm" variant="outline" disabled={exporting} onClick={() => void exportCsv()}>{exporting ? <Loader2 className="ml-2 size-4 animate-spin" /> : null}خروجی CSV</Button></div></div>
            {!existingSessions.length ? <Card><CardContent className="p-6 text-center text-sm text-muted-foreground">هنوز جلسه‌ای برای این باشگاه ثبت نشده است.</CardContent></Card> : existingSessions.map((session) => {
              const count = (status: AttendanceStatus) => session.records.filter((record) => record.status === status).length
              return <Card key={session.id}><CardContent className="space-y-3 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="font-bold">{session.title}</h3><p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><CalendarDays className="size-3.5" />{faDate(session.sessionDate)} · ثبت‌کننده: {session.createdBy.name}</p></div><div className="flex items-center gap-2"><button type="button" onClick={() => openEdit(session)} className="text-xs text-primary underline">ویرایش</button><span className="rounded-full bg-muted px-2.5 py-1 text-xs">{session.club.name}</span></div></div>
                <div className="flex flex-wrap gap-2 text-xs"><span className="rounded-full bg-emerald-500/10 px-2 py-1 text-emerald-700">حاضر {count('PRESENT')}</span><span className="rounded-full bg-destructive/10 px-2 py-1 text-destructive">غایب {count('ABSENT')}</span><span className="rounded-full bg-amber-500/10 px-2 py-1 text-amber-700">تأخیر {count('LATE')}</span><span className="rounded-full bg-sky-500/10 px-2 py-1 text-sky-700">موجه {count('EXCUSED')}</span></div>
                <details><summary className="cursor-pointer text-sm text-primary">نمایش فهرست اعضا</summary><ul className="mt-3 space-y-2 border-t pt-3">{session.records.map((record) => <li key={record.id} className="flex items-center justify-between gap-3 text-sm"><span>{record.membership.user.name}</span><span className="flex items-center gap-1 text-muted-foreground">{record.status === 'PRESENT' ? <Check className="size-4 text-emerald-600" /> : record.status === 'ABSENT' ? <X className="size-4 text-destructive" /> : null}{labels[record.status]}{record.lateMinutes ? ` · ${record.lateMinutes} دقیقه` : ''}</span></li>)}</ul></details>
              </CardContent></Card>
            })}
          </section>
        </>
      )}
    </div>
  )
}
