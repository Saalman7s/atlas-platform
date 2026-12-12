'use client'

import Link from 'next/link'
import { FormEvent, useEffect, useState } from 'react'
import { Alert, AlertDescription, Button, Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'

type Answer = { value: string; question: { prompt: string; dimension: string | null; type: string; order: number } }
type Submission = { id: string; status: string; score: number | null; reviewNote: string | null; submittedAt: string; user: { id: string; name: string }; answers: Answer[] }
type Assessment = { id: string; title: string; description: string | null; status: string; questions: { id: string; prompt: string; type: string; order: number }[]; submissions: Submission[] }
type ReviewDraft = { score: string; note: string }

export default function AssessmentManager() {
  const [assessments, setAssessments] = useState<Assessment[]>([])
  const [questionLines, setQuestionLines] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [reviews, setReviews] = useState<Record<string, ReviewDraft>>({})
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function refresh() {
    const response = await fetch('/api/assessments/manage')
    const body = await response.json()
    if (!response.ok) throw new Error(body.error || 'بارگذاری پنل ارزیابی انجام نشد.')
    setAssessments(body.assessments)
  }
  useEffect(() => {
    let active = true
    fetch('/api/assessments/manage').then(async (response) => {
      const body = await response.json()
      if (!response.ok) throw new Error(body.error || 'بارگذاری پنل ارزیابی انجام نشد.')
      if (active) setAssessments(body.assessments)
    }).catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'خطا در دریافت ارزیابی‌ها') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  async function createAssessment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(''); setSuccess('')
    const data = new FormData(event.currentTarget)
    const questions = questionLines.split('\n').map((line) => line.trim()).filter(Boolean).map((line) => {
      const isText = line.startsWith('متن:')
      return { prompt: isText ? line.slice(4).trim() : line, type: isText ? 'TEXT' : 'RATING', dimension: '' }
    })
    const response = await fetch('/api/assessments/manage', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title: data.get('title'), description: data.get('description'), status: data.get('publish') === 'on' ? 'PUBLISHED' : 'DRAFT', questions }) })
    const body = await response.json().catch(() => ({})); setSaving(false)
    if (!response.ok) return setError(body.error || 'ساخت ارزیابی انجام نشد.')
    setQuestionLines(''); setSuccess('ارزیابی ایجاد شد.'); event.currentTarget.reset(); await refresh()
  }

  async function review(submission: Submission) {
    const draft = reviews[submission.id] || { score: String(submission.score ?? ''), note: submission.reviewNote || '' }
    const score = Number(draft.score)
    if (!Number.isInteger(score) || score < 0 || score > 100) return setError('امتیاز باید عددی بین صفر تا صد باشد.')
    const response = await fetch(`/api/assessments/manage/submissions/${submission.id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ score, reviewNote: draft.note }) })
    const body = await response.json().catch(() => ({}))
    if (!response.ok) return setError(body.error || 'ثبت بازبینی انجام نشد.')
    setError(''); setSuccess('بازبینی ذخیره شد.'); await refresh()
  }

  async function changeStatus(assessment: Assessment) {
    const status = assessment.status === 'PUBLISHED' ? 'CLOSED' : 'PUBLISHED'
    const response = await fetch(`/api/assessments/manage/${assessment.id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ status }) })
    const body = await response.json().catch(() => ({}))
    if (!response.ok) return setError(body.error || 'تغییر وضعیت ارزیابی انجام نشد.')
    setSuccess(status === 'PUBLISHED' ? 'ارزیابی منتشر شد.' : 'ارزیابی بسته شد.')
    await refresh()
  }

  if (loading) return <p className="p-6 text-sm text-muted-foreground">در حال بارگذاری پنل ارزیابی…</p>
  return <div className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6"><header className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-semibold">مدیریت ارزیابی</h1><p className="mt-2 text-sm leading-7 text-muted-foreground">پرسش‌های کوتاه و روشن بسازید و پاسخ‌ها را با امتیاز و بازخورد بازبینی کنید.</p></div><Link className="text-sm text-primary underline" href="/dashboard/assessments">بازگشت به ارزیابی‌ها</Link></header>
    {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}{success && <Alert><AlertDescription>{success}</AlertDescription></Alert>}
    <Card><CardHeader><CardTitle className="text-base">ساخت ارزیابی</CardTitle></CardHeader><CardContent><form onSubmit={createAssessment} className="space-y-4">
      <label className="block space-y-1 text-sm">عنوان<input name="title" required minLength={3} maxLength={120} className="h-10 w-full rounded-md border bg-background px-3" /></label>
      <label className="block space-y-1 text-sm">راهنما<textarea name="description" maxLength={1000} rows={2} className="w-full rounded-md border bg-background p-3" /></label>
      <label className="block space-y-1 text-sm">پرسش‌ها<textarea required value={questionLines} onChange={(event) => setQuestionLines(event.target.value)} rows={6} className="w-full rounded-md border bg-background p-3 leading-7" placeholder={'هر پرسش را در یک خط بنویسید.\nپرسش‌های امتیازی از ۱ تا ۵ هستند.\nبرای پاسخ تشریحی از «متن:» شروع کنید.'} /><span className="text-xs text-muted-foreground">۲ تا ۲۰ پرسش. نمونه: «در پیگیری برنامه چقدر استمرار داشتی؟» یا «متن: چه چیزی کمکت کرد؟»</span></label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="publish" defaultChecked /><span>پس از ساخت منتشر شود</span></label>
      <Button variant="primary" disabled={saving}>{saving ? 'در حال ساخت…' : 'ساخت ارزیابی'}</Button>
    </form></CardContent></Card>
    {!assessments.length && <Card><CardContent className="p-5 text-sm text-muted-foreground">ارزیابی‌ای ساخته نشده است.</CardContent></Card>}
    {assessments.map((assessment) => <Card key={assessment.id}><CardHeader><CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base"><span>{assessment.title}</span><div className="flex items-center gap-2"><span className="text-sm font-normal text-muted-foreground">{assessment.status === 'PUBLISHED' ? 'منتشرشده' : assessment.status === 'DRAFT' ? 'پیش‌نویس' : 'بسته'} · {assessment.submissions.length} پاسخ</span><Button size="sm" variant="outline" onClick={() => changeStatus(assessment)}>{assessment.status === 'PUBLISHED' ? 'بستن' : 'انتشار'}</Button></div></CardTitle>{assessment.description && <p className="text-sm text-muted-foreground">{assessment.description}</p>}</CardHeader><CardContent className="space-y-4">
      {assessment.submissions.map((submission) => <section key={submission.id} className="space-y-3 rounded-lg border p-4"><div className="flex flex-wrap justify-between gap-2 text-sm"><p className="font-medium">{submission.user.name}</p><p className="text-muted-foreground">ارسال {new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' }).format(new Date(submission.submittedAt))} · {submission.status === 'REVIEWED' ? `امتیاز ${submission.score}/۱۰۰` : 'در انتظار بازبینی'}</p></div>{submission.answers.map((answer) => <div key={answer.question.prompt} className="rounded-md bg-muted/40 p-3 text-sm leading-6"><p className="font-medium">{answer.question.prompt}</p><p className="mt-1 whitespace-pre-wrap">{answer.value}</p></div>)}<div className="grid gap-3 sm:grid-cols-[120px_1fr_auto]"><label className="space-y-1 text-sm">امتیاز<input type="number" min="0" max="100" value={reviews[submission.id]?.score ?? String(submission.score ?? '')} onChange={(event) => setReviews((values) => ({ ...values, [submission.id]: { score: event.target.value, note: values[submission.id]?.note ?? submission.reviewNote ?? '' } }))} className="h-10 w-full rounded-md border bg-background px-3" /></label><label className="space-y-1 text-sm">بازخورد<textarea rows={2} maxLength={1000} value={reviews[submission.id]?.note ?? submission.reviewNote ?? ''} onChange={(event) => setReviews((values) => ({ ...values, [submission.id]: { score: values[submission.id]?.score ?? String(submission.score ?? ''), note: event.target.value } }))} className="w-full rounded-md border bg-background p-3" /></label><div className="self-end"><Button size="sm" variant="primary" onClick={() => review(submission)}>ثبت بازبینی</Button></div></div></section>)}
    </CardContent></Card>)}
  </div>
}
