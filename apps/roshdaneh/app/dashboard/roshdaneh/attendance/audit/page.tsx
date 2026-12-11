'use client'

import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Alert, AlertDescription, Button, Card, CardContent } from '@atlas/ui'
import { ChevronLeft, ChevronRight, Download, Loader2, RefreshCw, ScrollText } from 'lucide-react'
import { attendanceAuditActionLabels, describeAudit } from '@/lib/attendance-audit-format'

type Log = {
  id: string
  action: string
  details: Record<string, unknown> | null
  actorId: string
  actorName: string | null
  clubId: string | null
  clubName: string | null
  subjectName?: string | null
  createdAt: string
}

type Club = { id: string; name: string }

const PAGE_SIZE = 50

const faDate = (value: string) => new Date(value).toLocaleString('fa-IR', { dateStyle: 'medium', timeStyle: 'short' })

type Filters = { club: string; from: string; to: string; q: string; action: string }

function buildParams(filters: Filters, extra: Record<string, string> = {}): URLSearchParams {
  const params = new URLSearchParams(extra)
  if (filters.club) params.set('clubId', filters.club)
  if (filters.action) params.set('action', filters.action)
  if (filters.from) params.set('from', new Date(`${filters.from}T00:00:00`).toISOString())
  if (filters.to) params.set('to', new Date(`${filters.to}T23:59:59.999`).toISOString())
  if (filters.q) params.set('q', filters.q)
  return params
}

function AuditView() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [logs, setLogs] = useState<Log[]>([])
  const [clubs, setClubs] = useState<Club[]>([])
  const [clubFilter, setClubFilter] = useState(searchParams.get('club') ?? '')
  const [fromDate, setFromDate] = useState(searchParams.get('from') ?? '')
  const [toDate, setToDate] = useState(searchParams.get('to') ?? '')
  const [query, setQuery] = useState(searchParams.get('q') ?? '')
  const [actionFilter, setActionFilter] = useState(searchParams.get('action') ?? '')
  const [search, setSearch] = useState(searchParams.get('q') ?? '')
  const [page, setPage] = useState(() => Math.max(1, Number(searchParams.get('page')) || 1))
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState('')
  const requestRef = useRef<AbortController | null>(null)

  const load = useCallback(async () => {
    requestRef.current?.abort()
    const controller = new AbortController()
    requestRef.current = controller
    setLoading(true)
    setError('')
    try {
      const params = buildParams(
        { club: clubFilter, from: fromDate, to: toDate, q: search, action: actionFilter },
        { page: String(page), pageSize: String(PAGE_SIZE) },
      )
      const res = await fetch(`/api/attendance/audit?${params.toString()}`, { cache: 'no-store', signal: controller.signal })
      const body = await res.json().catch(() => ({}))
      if (controller.signal.aborted) return
      if (!res.ok) throw new Error((body as { error?: string }).error || 'دریافت گزارش انجام نشد.')
      setLogs((body as { logs?: Log[] }).logs ?? [])
      setClubs((body as { clubs?: Club[] }).clubs ?? [])
      setTotal((body as { total?: number }).total ?? 0)
    } catch (reason) {
      if (controller.signal.aborted) return
      setError(reason instanceof Error ? reason.message : 'دریافت گزارش انجام نشد.')
    } finally {
      if (!controller.signal.aborted) setLoading(false)
    }
  }, [clubFilter, fromDate, toDate, search, actionFilter, page])

  useEffect(() => { void load() }, [load])
  useEffect(() => () => { requestRef.current?.abort() }, [])

  useEffect(() => {
    const next = query.trim()
    if (next === search) return
    const timer = setTimeout(() => { setSearch(next); setPage(1) }, 350)
    return () => clearTimeout(timer)
  }, [query, search])

  useEffect(() => {
    const params = new URLSearchParams()
    if (clubFilter) params.set('club', clubFilter)
    if (fromDate) params.set('from', fromDate)
    if (toDate) params.set('to', toDate)
    if (search) params.set('q', search)
    if (actionFilter) params.set('action', actionFilter)
    if (page > 1) params.set('page', String(page))
    const queryString = params.toString()
    const next = queryString ? `${pathname}?${queryString}` : pathname
    if (`${window.location.pathname}${window.location.search}` !== next) {
      router.replace(next, { scroll: false })
    }
  }, [clubFilter, fromDate, toDate, search, actionFilter, page, pathname, router])

  async function exportCsv() {
    setExporting(true)
    setError('')
    try {
      const params = buildParams({ club: clubFilter, from: fromDate, to: toDate, q: search, action: actionFilter }, { format: 'csv' })
      const res = await fetch(`/api/attendance/audit?${params.toString()}`, { cache: 'no-store' })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error((body as { error?: string }).error || 'خروجی انجام نشد.')
      }
      const url = URL.createObjectURL(await res.blob())
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = `roshdaneh-attendance-audit-${fromDate || 'all'}-${toDate || 'all'}.csv`
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      URL.revokeObjectURL(url)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'خروجی انجام نشد.')
    } finally {
      setExporting(false)
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const isFiltered = Boolean(clubFilter || fromDate || toDate || search || actionFilter)
  const hasDateFilter = Boolean(fromDate || toDate)
  const emptyMessage = search
    ? 'برای این جست‌وجو تغییری ثبت نشده است.'
    : actionFilter
      ? 'از این نوع تغییری ثبت نشده است.'
      : hasDateFilter
        ? 'در این بازه تغییری ثبت نشده است.'
        : clubFilter
          ? 'برای این باشگاه تغییری ثبت نشده است.'
          : 'هنوز تغییری ثبت نشده است.'

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4 md:p-6" dir="rtl">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/dashboard/roshdaneh/attendance" aria-label="بازگشت" className="text-muted-foreground"><ChevronLeft className="size-5" /></Link>
          <div><h1 className="text-xl font-black">گزارش تغییرات حضور و غیاب</h1><p className="text-sm text-muted-foreground">تغییر نقش و حذف اعضا، با ثبت‌کننده و زمان</p></div>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" disabled={exporting} onClick={() => void exportCsv()}>{exporting ? <Loader2 className="ml-1 size-4 animate-spin" /> : <Download className="ml-1 size-4" />}خروجی CSV</Button>
          <Button size="sm" variant="outline" disabled={loading} onClick={() => void load()}><RefreshCw className="ml-1 size-4" />تازه‌سازی</Button>
        </div>
      </header>

      <div className="flex flex-wrap items-end gap-3 text-sm">
        <label className="flex flex-col gap-1">جست‌وجو<input type="search" value={query} maxLength={100} onChange={(event) => setQuery(event.target.value)} placeholder="نام عضو یا انجام‌دهنده" className="h-10 rounded-md border bg-background px-3" /></label>
        <label className="flex items-center gap-2">نوع تغییر<select value={actionFilter} onChange={(event) => { setActionFilter(event.target.value); setPage(1) }} className="h-10 rounded-md border bg-background px-3"><option value="">همهٔ انواع</option>{Object.entries(attendanceAuditActionLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label className="flex items-center gap-2">باشگاه<select value={clubFilter} onChange={(event) => { setClubFilter(event.target.value); setPage(1) }} className="h-10 rounded-md border bg-background px-3"><option value="">همهٔ باشگاه‌ها</option>{clubs.map((club) => <option key={club.id} value={club.id}>{club.name}</option>)}</select></label>
        <label className="flex flex-col gap-1">از تاریخ<input type="date" value={fromDate} onChange={(event) => { setFromDate(event.target.value); setPage(1) }} className="h-10 rounded-md border bg-background px-3" /></label>
        <label className="flex flex-col gap-1">تا تاریخ<input type="date" value={toDate} onChange={(event) => { setToDate(event.target.value); setPage(1) }} className="h-10 rounded-md border bg-background px-3" /></label>
        {isFiltered && <Button size="sm" variant="outline" onClick={() => { setClubFilter(''); setFromDate(''); setToDate(''); setQuery(''); setSearch(''); setActionFilter(''); setPage(1) }}>پاک کردن فیلترها</Button>}
      </div>
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="size-7 animate-spin text-primary" /></div>
      ) : !logs.length ? (
        <Card><CardContent className="space-y-2 p-6 text-center"><ScrollText className="mx-auto size-8 text-muted-foreground" /><p className="font-bold">{emptyMessage}</p></CardContent></Card>
      ) : (
        <Card><CardContent className="space-y-2 p-4">
          {logs.map((log) => {
            const description = describeAudit(log)
            return (
            <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{attendanceAuditActionLabels[log.action] ?? log.action}</p>
                {description && <p className="text-xs text-muted-foreground">{description}</p>}
                <p className="text-xs text-muted-foreground">باشگاه: {log.clubName ?? '—'}</p>
              </div>
              <div className="text-left text-xs text-muted-foreground">
                <p>انجام‌دهنده: {log.actorName ?? log.actorId}</p>
                <p dir="ltr">{faDate(log.createdAt)}</p>
              </div>
            </div>
            )
          })}
        </CardContent></Card>
      )}

      {total > 0 && (
        <div className="flex items-center justify-between gap-3 text-sm">
          <Button size="sm" variant="outline" disabled={loading || page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}><ChevronRight className="ml-1 size-4" />جدیدتر</Button>
          <span className="text-muted-foreground">صفحهٔ {page} از {totalPages} — {total} مورد</span>
          <Button size="sm" variant="outline" disabled={loading || page >= totalPages} onClick={() => setPage((value) => Math.min(totalPages, value + 1))}>قدیمی‌تر<ChevronLeft className="mr-1 size-4" /></Button>
        </div>
      )}
    </div>
  )
}

export default function AttendanceAuditPage() {
  return (
    <Suspense fallback={<div className="flex justify-center py-16"><Loader2 className="size-7 animate-spin text-primary" /></div>}>
      <AuditView />
    </Suspense>
  )
}
