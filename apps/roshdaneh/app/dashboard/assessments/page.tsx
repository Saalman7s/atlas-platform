'use client'

import Link from 'next/link'
import { FormEvent, useEffect, useState } from 'react'
import { Alert, AlertDescription, Button, Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'

type Question = { id: string; prompt: string; dimension: string | null; type: 'RATING' | 'TEXT'; order: number }
type Submission = { id: string; status: string; score: number | null; reviewNote: string | null; submittedAt: string; reviewedAt: string | null; answers: { questionId: string; value: string }[] }
type Assessment = { id: string; title: string; description: string | null; createdAt: string; questions: Question[]; submissions: Submission[] }

export default function AssessmentsPage() {
  const [assessments, setAssessments] = useState<Assessment[]>([])
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function refresh() {
    const response = await fetch('/api/assessments')
    const body = await response.json()
    if (!response.ok) throw new Error(body.error || 'بارگذاری ارزیابی‌ها انجام نشد.')
    setAssessments(body.assessments)
  }
  useEffect(() => {
    let active = true
    fetch('/api/assessments').then(async (response) => {
      const body = await response.json()
      if (!response.ok) throw new Error(body.error || 'بارگذاری ارزیابی‌ها انجام نشد.')
      if (active) setAssessments(body.assessments)
    }).catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'خطا در دریافت ارزیابی‌ها') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>, assessment: Assessment) {
    event.preventDefault(); setBusy(assessment.id); setError(''); setSuccess('')
    const response = await fetch(`/api/assessments/${assessment.id}/submit`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ answers: assessment.questions.map((question) => ({ questionId: question.id, value: answers[`${assessment.id}:${question.id}`] || '' })) }) })
    const body = await response.json().catch(() => ({})); setBusy('')
    if (!response.ok) return setError(body.error || 'ثبت پاسخ‌ها انجام نشد.')
    setSuccess('پاسخ‌های شما ثبت شد و برای بازبینی فرستاده شد.'); await refresh()
  }

  if (loading) return <p className="p-6 text-sm text-muted-foreground">در حال دریافت ارزیابی‌ها…</p>
  return <div className="mx-auto max-w-4xl space-y-5 p-4 sm:p-6"><header className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-semibold">ارزیابی و بازخورد</h1><p className="mt-2 text-sm leading-7 text-muted-foreground">پاسخ‌ها برای رشد و گفت‌وگوی سازنده استفاده می‌شوند. نتیجه پس از بازبینی مدیر مجموعه در همین‌جا قرار می‌گیرد.</p></div><Link className="text-sm text-primary underline" href="/dashboard/assessments/manage">مدیریت ارزیابی‌ها</Link></header>
    {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}{success && <Alert><AlertDescription>{success}</AlertDescription></Alert>}
    {!assessments.length && <Card><CardContent className="p-6 text-sm text-muted-foreground">در حال حاضر ارزیابی فعالی منتشر نشده است.</CardContent></Card>}
    {assessments.map((assessment) => {
      const submission = assessment.submissions[0]
      return <Card key={assessment.id}><CardHeader><CardTitle className="text-lg">{assessment.title}</CardTitle>{assessment.description && <p className="text-sm leading-7 text-muted-foreground">{assessment.description}</p>}</CardHeader><CardContent>
        {submission ? <div className="space-y-3 rounded-lg border p-4 text-sm"><p>وضعیت: <strong>{submission.status === 'REVIEWED' ? 'بازبینی شده' : 'در انتظار بازبینی'}</strong></p><p className="text-muted-foreground">ثبت‌شده در {new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' }).format(new Date(submission.submittedAt))}</p>{submission.score !== null && <p>امتیاز بازبینی: <strong>{submission.score} از ۱۰۰</strong></p>}{submission.reviewNote && <div className="rounded-md bg-muted/50 p-3 leading-6">یادداشت بازبین: {submission.reviewNote}</div>}</div> : <form onSubmit={(event) => submit(event, assessment)} className="space-y-5">{assessment.questions.map((question) => <label key={question.id} className="block space-y-2 rounded-lg border p-4 text-sm"><span className="block font-medium">{question.order + 1}. {question.prompt}</span>{question.dimension && <span className="block text-xs text-muted-foreground">محور: {question.dimension}</span>}{question.type === 'RATING' ? <div className="flex flex-wrap gap-2">{[1, 2, 3, 4, 5].map((score) => <label key={score} className="flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2"><input type="radio" name={`${assessment.id}-${question.id}`} value={score} checked={answers[`${assessment.id}:${question.id}`] === String(score)} onChange={(event) => setAnswers((values) => ({ ...values, [`${assessment.id}:${question.id}`]: event.target.value }))} required /><span>{score}</span></label>)}</div> : <textarea value={answers[`${assessment.id}:${question.id}`] || ''} onChange={(event) => setAnswers((values) => ({ ...values, [`${assessment.id}:${question.id}`]: event.target.value }))} required maxLength={1000} rows={3} className="w-full rounded-md border bg-background p-3" />}</label>)}<p className="text-xs leading-5 text-muted-foreground">پس از ارسال، پاسخ قابل ویرایش نیست. برای اصلاح آن با مدیر مجموعه تماس بگیرید.</p><Button variant="primary" disabled={!!busy}>{busy === assessment.id ? 'در حال ثبت…' : 'ارسال برای بازبینی'}</Button></form>}
      </CardContent></Card>
    })}
  </div>
}
