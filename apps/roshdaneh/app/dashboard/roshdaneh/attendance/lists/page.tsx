'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card, CardContent, Input } from '@atlas/ui'
import { governanceNavigationKey } from '@/components/roshdaneh/governance-navigation'
import { useReauthRequest } from '@/app/reauth-provider'
import { control, ListSettings, listApi, readJson, type Status } from './list-settings'

type List = { id: string; title: string; archivedAt: string | null }
type Session = { id: string; title: string; sessionDate: string; archivedAt: string | null; version: number }
type RecordRow = { userId: string; name: string; statusCode: string | null; statusLabel: string | null; note: string | null; markedByName: string | null }
type Detail = {
  list: List; userId: string; canManage: boolean; canAudit: boolean; canAssign: boolean; canConfigureRoster: boolean; canEdit: boolean; canExport: boolean;
  statuses: Status[]; sessions: Array<Session & { _count: { records: number } }>; nextOffset: number | null;
} & Pick<Parameters<typeof ListSettings>[0], 'rules' | 'supervisors'>
type Marks = { statusCode: string | null; note: string | null }
type RequestChange = <T>(url: string, method: 'POST' | 'PATCH', data: object) => Promise<T | null>
type AuditItem = {
  id: string; actorId: string; actorName: string | null; action: string; createdAt: string;
  details: { changes?: { userId: string; previous: { name: string; statusLabel: string | null; note: string | null }; current: { statusLabel: string | null; note: string | null } }[] } | null;
}
const auditNames: Record<string, string> = {
  ATTENDANCE_LIST_CREATE: 'ایجاد فهرست', ATTENDANCE_LIST_RENAME: 'تغییر نام', ATTENDANCE_LIST_ARCHIVE: 'بایگانی فهرست',
  ATTENDANCE_LIST_RULE_ADD: 'افزودن قاعده', ATTENDANCE_LIST_RULE_REVOKE: 'لغو قاعده',
  ATTENDANCE_LIST_SUPERVISOR_SET: 'ثبت مجوز ناظر', ATTENDANCE_LIST_SUPERVISOR_REVOKE: 'لغو مجوز ناظر', ATTENDANCE_LIST_STATUS_SET: 'تغییر وضعیت سفارشی',
  ATTENDANCE_LIST_SESSION_CREATE: 'ایجاد جلسه و ثبت فهرست اعضا', ATTENDANCE_LIST_SESSION_MARK: 'ثبت یا اصلاح حضور', ATTENDANCE_LIST_SESSION_ARCHIVE: 'بایگانی جلسه',
}

const displayDate = (date: string) => new Date(date).toLocaleDateString('fa-IR', { timeZone: 'UTC' })
const calendarToday = () => {
  const today = new Date()
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
}

function Pagination({ offset, next, pageSize, change, busy }: { offset: number; next: number | null; pageSize: number; change: (offset: number) => void; busy: boolean }) {
  if (!offset && next === null) return null
  return <div className="flex gap-2">
    <Button size="sm" variant="outline" disabled={!offset || busy} onClick={() => change(Math.max(0, offset - pageSize))}>صفحهٔ قبل</Button>
    <Button size="sm" variant="outline" disabled={next === null || busy} onClick={() => { if (next !== null) change(next) }}>صفحهٔ بعد</Button>
  </div>
}

function SessionMarks({ records, statuses, canEdit, busy, onSave }: {
  records: RecordRow[]; statuses: Status[]; canEdit: boolean; busy: boolean;
  onSave: (records: (Marks & { userId: string })[]) => Promise<void>;
}) {
  const [draft, setDraft] = useState<Record<string, Marks>>({})
  return <form className="space-y-3" onSubmit={(event) => {
    event.preventDefault()
    void onSave(Object.entries(draft).map(([userId, mark]) => ({ userId, ...mark })))
  }}>
    <ul className="divide-y rounded-lg border">{records.map((record) => {
      const current = draft[record.userId] ?? { statusCode: record.statusCode, note: record.note }
      const update = (patch: Partial<Marks>) => setDraft((items) => ({ ...items, [record.userId]: { ...current, ...patch } }))
      return <li className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm" key={record.userId}>
        <div><p className="font-medium">{record.name}</p>{record.markedByName && <p className="text-xs text-muted-foreground">ثبت‌کنندهٔ آخر: {record.markedByName}</p>}</div>
        {canEdit ? <div className="flex flex-wrap gap-2">
          <select className={control} aria-label={`وضعیت ${record.name}`} value={current.statusCode ?? ''} disabled={busy}
            onChange={(event) => update({ statusCode: event.target.value || null })}>
            <option value="">ثبت نشده</option>
            {record.statusCode && !statuses.some(({ active, code }) => active && code === record.statusCode) && <option value={record.statusCode}>{record.statusLabel}</option>}
            {statuses.filter(({ active }) => active).map(({ code, label }) => <option value={code} key={code}>{label}</option>)}
          </select>
          <Input aria-label={`یادداشت ${record.name}`} className="w-40" value={current.note ?? ''} maxLength={300} placeholder="یادداشت"
            disabled={busy} onChange={(event) => update({ note: event.target.value || null })} />
        </div> : <span>{record.statusLabel ?? 'ثبت نشده'}{record.note ? ` · ${record.note}` : ''}</span>}
      </li>
    })}</ul>
    {canEdit && <Button type="submit" disabled={busy || !Object.keys(draft).length}>ذخیرهٔ حضور</Button>}
  </form>
}

function SessionPanel({ listPath, sessionId, detail, busy, send }: { listPath: string; sessionId: string; detail: Detail; busy: boolean; send: RequestChange }) {
  const privilegedRequest = useReauthRequest()
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState('')
  const [offset, setOffset] = useState(0)
  const path = `${listPath}/sessions/${sessionId}`
  const query = useQuery({ queryKey: ['attendance-lists', path, offset], queryFn: ({ signal }) => fetch(`${path}?offset=${offset}`, { signal })
    .then(readJson<{ session: Session & { createdByName: string | null; records: RecordRow[]; nextOffset: number | null } }>) })
  if (query.error) return <p role="alert" className="text-destructive">{query.error.message}</p>
  const session = query.data?.session
  if (!session) return <p role="status">در حال دریافت جلسه…</p>
  const locked = Boolean(detail.list.archivedAt || session.archivedAt)
  async function download() {
    setExportError('')
    setExporting(true)
    try {
      const response = await privilegedRequest(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'export' }) })
      if (!response.ok) await readJson(response)
      const url = URL.createObjectURL(await response.blob())
      const link = document.createElement('a')
      link.href = url
      link.download = 'attendance.csv'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (issue) {
      setExportError(issue instanceof Error ? issue.message : 'دریافت خروجی انجام نشد.')
    } finally { setExporting(false) }
  }
  return <section className="space-y-3" aria-label="سوابق جلسه">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div><h3 className="font-bold">{session.title} · {displayDate(session.sessionDate)}</h3>
        {session.createdByName && <p className="text-sm text-muted-foreground">ایجادکننده: {session.createdByName}</p>}
        {session.archivedAt && <p className="text-sm text-muted-foreground">جلسه بایگانی شده است.</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        {detail.canExport && <Button size="sm" variant="outline" disabled={exporting || busy} onClick={() => void download()}>دریافت CSV</Button>}
        {detail.canManage && !locked && <Button size="sm" variant="outline" disabled={busy} onClick={() => {
          if (window.confirm('این جلسه بایگانی شود؟')) void send(path, 'PATCH', { action: 'archive', version: session.version })
        }}>بایگانی جلسه</Button>}
      </div>
    </div>
    {exportError && <p role="alert" className="text-sm text-destructive">{exportError}</p>}
    <SessionMarks key={`${session.id}-${session.version}-${offset}`} records={session.records} statuses={detail.statuses} canEdit={detail.canEdit && !locked} busy={busy}
      onSave={async (records) => { await send(path, 'PATCH', { action: 'mark', version: session.version, records }) }} />
    <Pagination offset={offset} next={session.nextOffset} change={setOffset} pageSize={100} busy={busy || query.isFetching} />
  </section>
}

function AuditPanel({ path }: { path: string }) {
  const [offset, setOffset] = useState(0)
  const query = useQuery({ queryKey: ['attendance-lists', path, 'audit', offset], queryFn: ({ signal }) => fetch(`${path}?auditOffset=${offset}`, { signal })
    .then(readJson<{ audit: AuditItem[]; nextAuditOffset: number | null }>) })
  if (query.error) return <p role="alert" className="text-destructive">{query.error.message}</p>
  if (!query.data) return <p role="status">در حال دریافت تاریخچه…</p>
  return <div className="space-y-3">
    <ul className="space-y-2">{query.data.audit.map((event) => <li key={event.id} className="rounded-md border p-2 text-sm">
      <p className="font-semibold">{auditNames[event.action] ?? event.action}</p>
      <p className="text-muted-foreground">{event.actorName ?? event.actorId} · {new Date(event.createdAt).toLocaleString('fa-IR')}</p>
      {event.details?.changes && <details><summary>جزئیات اصلاح</summary><ul className="space-y-1">{event.details.changes.map(({ userId, previous, current }) => <li key={userId}>
        {previous.name} · از «{previous.statusLabel ?? 'ثبت نشده'}» به «{current.statusLabel ?? 'ثبت نشده'}»
        {previous.note !== current.note ? ` · یادداشت از «${previous.note ?? 'خالی'}» به «${current.note ?? 'خالی'}»` : ''}
      </li>)}</ul></details>}
    </li>)}</ul>
    <Pagination offset={offset} next={query.data.nextAuditOffset} change={setOffset} pageSize={100} busy={query.isFetching} />
  </div>
}

function ListPanel({ listId, send, busy }: { listId: string; send: RequestChange; busy: boolean }) {
  const path = `${listApi}/${listId}`
  const [offset, setOffset] = useState(0)
  const [sessionId, setSessionId] = useState('')
  const [sessionTitle, setSessionTitle] = useState('')
  const [sessionDate, setSessionDate] = useState(calendarToday)
  const [showAudit, setShowAudit] = useState(false)
  const query = useQuery({ queryKey: ['attendance-lists', path, offset], queryFn: ({ signal }) => fetch(`${path}?offset=${offset}`, { signal }).then(readJson<Detail>) })
  if (query.error) return <p role="alert" className="text-destructive">{query.error.message}</p>
  const detail = query.data
  if (!detail) return <p role="status">در حال دریافت فهرست…</p>
  const archived = Boolean(detail.list.archivedAt)
  return <Card><CardContent className="space-y-5 p-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="min-w-0 text-lg font-bold [overflow-wrap:anywhere]">{detail.list.title}{archived ? ' (بایگانی‌شده)' : ''}</h2>
      {detail.canManage && !archived && <Button variant="outline" size="sm" disabled={busy} onClick={() => {
        if (window.confirm('این فهرست بایگانی شود؟ سابقهٔ جلسات در دسترس می‌ماند.')) void send(path, 'PATCH', { action: 'archive' })
      }}>بایگانی فهرست</Button>}
    </div>
    {detail.canManage && <ListSettings rules={detail.rules} supervisors={detail.supervisors} statuses={detail.statuses} ownId={detail.userId}
      archived={archived} canConfigureRoster={detail.canConfigureRoster} canAssign={detail.canAssign} busy={busy} save={async (body) => Boolean(await send(path, 'PATCH', body))} />}
    {detail.canEdit && !archived && <form className="flex flex-wrap items-end gap-2" onSubmit={async (event) => {
      event.preventDefault()
      const created = await send<{ session: Session }>(`${path}/sessions`, 'POST', { title: sessionTitle, sessionDate })
      if (created) { setSessionTitle(''); setOffset(0); setSessionId(created.session.id) }
    }}>
      <label className="grid text-sm">عنوان جلسه<Input value={sessionTitle} onChange={(event) => setSessionTitle(event.target.value)} minLength={2} maxLength={160} required /></label>
      <label className="grid text-sm">تاریخ جلسه<input className={control} type="date" value={sessionDate} onChange={(event) => setSessionDate(event.target.value)} required /></label>
      <Button type="submit" disabled={busy}>ایجاد جلسه</Button>
    </form>}
    <section className="space-y-2" aria-label="جلسات فهرست">
      {!detail.sessions.length && <p className="text-sm text-muted-foreground">جلسه‌ای ثبت نشده است.</p>}
      <div className="flex flex-wrap gap-2">{detail.sessions.map((session) => <Button key={session.id} type="button" size="sm" aria-pressed={sessionId === session.id}
        className="h-auto min-h-8 max-w-full whitespace-normal text-start [overflow-wrap:anywhere]" variant={sessionId === session.id ? 'primary' : 'outline'} onClick={() => setSessionId(session.id)}>
        {session.title} · {displayDate(session.sessionDate)} · {session._count.records.toLocaleString('fa-IR')} نفر{session.archivedAt ? ' (بایگانی)' : ''}
      </Button>)}</div>
      <Pagination offset={offset} next={detail.nextOffset} change={setOffset} pageSize={50} busy={query.isFetching} />
    </section>
    {sessionId && <SessionPanel key={sessionId} listPath={path} sessionId={sessionId} detail={detail} busy={busy} send={send} />}
    {detail.canAudit && <section className="space-y-3 border-t pt-3"><Button size="sm" variant="outline" aria-expanded={showAudit}
      onClick={() => setShowAudit(!showAudit)}>{showAudit ? 'بستن تاریخچه' : 'تاریخچهٔ تغییرات'}</Button>{showAudit && <AuditPanel path={path} />}</section>}
  </CardContent></Card>
}

export default function IndependentAttendancePage() {
  const privilegedRequest = useReauthRequest()
  const cache = useQueryClient()
  const [title, setTitle] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const directory = useQuery({ queryKey: ['attendance-lists', 'directory'], queryFn: ({ signal }) => fetch(listApi, { signal }).then(readJson<{ lists: List[]; canCreate: boolean }>) })
  const send: RequestChange = async <T,>(url: string, method: 'POST' | 'PATCH', data: object) => {
    setBusy(true)
    setError('')
    try {
      const response = await privilegedRequest(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      const result = await readJson<T>(response)
      await cache.invalidateQueries({ queryKey: ['attendance-lists'] })
      await cache.invalidateQueries({ queryKey: governanceNavigationKey })
      return result
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'ثبت تغییرات انجام نشد.')
      await cache.invalidateQueries({ queryKey: ['attendance-lists'] })
      return null
    } finally { setBusy(false) }
  }
  const selected = directory.data?.lists.find(({ id }) => id === selectedId) ?? directory.data?.lists[0]
  return <main className="space-y-4 p-4 md:p-6" dir="rtl">
    <header className="flex flex-wrap items-center justify-between gap-2"><h1 className="text-xl font-black">فهرست‌های مستقل حضور و غیاب</h1>
      <Link href="/dashboard/roshdaneh/attendance" className="text-sm text-primary underline">حضور و غیاب باشگاه</Link>
    </header>
    {directory.data?.canCreate && <form className="flex flex-wrap items-end gap-2" onSubmit={async (event) => {
      event.preventDefault()
      const result = await send<{ list: List }>(listApi, 'POST', { title })
      if (result) { setSelectedId(result.list.id); setTitle('') }
    }}>
      <label className="grid text-sm">نام فهرست تازه<Input required minLength={2} maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} /></label>
      <Button type="submit" disabled={busy}>ایجاد فهرست</Button>
    </form>}
    {(error || directory.error) && <p role="alert" className="text-sm text-destructive">{error || directory.error?.message}</p>}
    {directory.isPending && <p role="status">در حال دریافت فهرست‌ها…</p>}
    {directory.data?.lists.length === 0 && <p className="text-sm text-muted-foreground">فهرستی در دسترس نیست.</p>}
    {selected && <label className="grid w-full max-w-md grid-cols-[minmax(0,1fr)] text-sm">فهرست<select className={`${control} w-full min-w-0`} value={selected.id} disabled={busy} onChange={(event) => setSelectedId(event.target.value)}>
      {directory.data?.lists.map((list) => <option value={list.id} key={list.id}>{list.title}{list.archivedAt ? ' (بایگانی)' : ''}</option>)}
    </select></label>}
    {selected && <ListPanel key={selected.id} listId={selected.id} send={send} busy={busy} />}
  </main>
}
