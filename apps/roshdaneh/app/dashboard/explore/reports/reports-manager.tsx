'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Alert, AlertDescription, Button, Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'

type Report = {
  id: string; reason: string; details: string | null; createdAt: string
  reporter: { id: string; name: string }
  post: { id: string; content: string; status: string; createdAt: string; author: { id: string; name: string }; club: { id: string; name: string } | null }
}
const reasonLabels: Record<string, string> = { SPAM: 'هرزنامه', HARASSMENT: 'آزار یا توهین', INAPPROPRIATE: 'محتوای نامناسب', MISINFORMATION: 'اطلاعات گمراه‌کننده', OTHER: 'سایر موارد' }
const dateLabel = (value: string) => new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))

export default function ExploreReportsManager() {
  const [reports, setReports] = useState<Report[]>([])
  const [cursor, setCursor] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState('')
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function load(nextCursor?: string, append = false) {
    const query = nextCursor ? `?cursor=${encodeURIComponent(nextCursor)}` : ''
    const response = await fetch(`/api/explore/reports${query}`)
    const body = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(body.error || 'بارگذاری گزارش‌ها انجام نشد.')
    setReports((items) => append ? [...items, ...body.reports] : body.reports)
    setCursor(body.nextCursor)
  }

  useEffect(() => {
    let active = true
    fetch('/api/explore/reports').then(async (response) => {
      const body = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(body.error || 'بارگذاری گزارش‌ها انجام نشد.')
      if (active) { setReports(body.reports); setCursor(body.nextCursor) }
    }).catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'بارگذاری گزارش‌ها انجام نشد.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  async function decide(report: Report, decision: 'HIDE_POST' | 'DISMISS') {
    setBusy(report.id); setError(''); setSuccess('')
    const response = await fetch(`/api/explore/reports/${report.id}`, {
      method: 'PATCH', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ decision, reviewNote: notes[report.id] || '' }),
    })
    const body = await response.json().catch(() => ({})); setBusy('')
    if (!response.ok) return setError(body.error || 'ثبت تصمیم انجام نشد.')
    setReports((items) => items.filter((item) => decision === 'HIDE_POST' ? item.post.id !== report.post.id : item.id !== report.id))
    setSuccess(decision === 'HIDE_POST' ? 'نوشته پنهان و گزارش‌های باز آن بسته شدند.' : 'این گزارش بسته شد و نوشته به فید بازمی‌گردد.')
  }

  return <div className="mx-auto max-w-4xl space-y-5 p-4 sm:p-6">
    <header className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-semibold">رسیدگی به گزارش‌های Explore</h1><p className="mt-2 text-sm leading-7 text-muted-foreground">گزارش‌ها فقط برای مدیران سازمان نمایش داده می‌شوند. پنهان‌کردن نوشته، همهٔ گزارش‌های باز همان نوشته را می‌بندد.</p></div><Link className="text-sm text-primary underline" href="/dashboard">بازگشت به Explore</Link></header>
    {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}{success && <Alert><AlertDescription>{success}</AlertDescription></Alert>}
    {loading && <p className="py-8 text-center text-sm text-muted-foreground">در حال دریافت گزارش‌ها…</p>}
    {!loading && !reports.length && <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">گزارش بازی برای رسیدگی وجود ندارد.</CardContent></Card>}
    {reports.map((report) => <Card key={report.id}><CardHeader><CardTitle className="flex flex-wrap justify-between gap-2 text-base"><span>{reasonLabels[report.reason] || report.reason}</span><span className="text-xs font-normal text-muted-foreground">{dateLabel(report.createdAt)}</span></CardTitle></CardHeader><CardContent className="space-y-3 text-sm leading-7"><p>گزارش‌دهنده: {report.reporter.name} · نویسنده: {report.post.author.name}{report.post.club ? ` · ${report.post.club.name}` : ''}</p><blockquote className="whitespace-pre-wrap rounded-lg bg-muted/40 p-3">{report.post.content}</blockquote>{report.details && <p>توضیح گزارش: {report.details}</p>}{report.post.status === 'HIDDEN' && <p className="text-muted-foreground">این نوشته از قبل پنهان شده است.</p>}<label className="block">یادداشت رسیدگی<textarea value={notes[report.id] || ''} onChange={(event) => setNotes((values) => ({ ...values, [report.id]: event.target.value }))} maxLength={1000} rows={2} className="mt-1 w-full rounded-md border bg-background p-3" /></label><div className="flex flex-wrap gap-2"><Button variant="destructive" disabled={busy === report.id} onClick={() => decide(report, 'HIDE_POST')}>پنهان‌کردن نوشته</Button><Button variant="outline" disabled={busy === report.id} onClick={() => decide(report, 'DISMISS')}>رد گزارش و حفظ نوشته</Button></div></CardContent></Card>)}
    {cursor && <Button variant="outline" className="w-full" disabled={loading} onClick={async () => { setLoading(true); setError(''); try { await load(cursor, true) } catch (cause) { setError(cause instanceof Error ? cause.message : 'بارگذاری گزارش‌ها انجام نشد.') } finally { setLoading(false) } }}>گزارش‌های بیشتر</Button>}
  </div>
}
