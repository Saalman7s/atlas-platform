'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, CardContent } from '@atlas/ui'
import { ClipboardList, ChevronLeft, Star, Users } from 'lucide-react'

interface SurveyTopic { id: string; title: string }
interface SurveyResponse { id: string; personName: string; overallScore: number | null; npsScore: number | null; wouldReturn: boolean | null; comment: string | null; submittedAt: string }

export default function SurveyPage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [topics, setTopics] = useState<SurveyTopic[]>([])
  const [responses, setResponses] = useState<SurveyResponse[]>([])
  const [tab, setTab] = useState<'results' | 'responses'>('results')

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/mizban/survey')
      if (!res.ok) throw new Error('fetch failed')
      const data = await res.json()
      setTopics(data.topics ?? [])
      setResponses(data.responses ?? [])
    } catch {
      setError('بارگذاری ناموفق بود')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const avg = responses.length ? (responses.reduce((s, r) => s + (r.overallScore ?? 0), 0) / responses.length).toFixed(1) : '0'

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">نظرسنجی</h1>
      </div>

      {loading && <p className="text-sm text-muted-foreground">در حال بارگذاری…</p>}
      {error && <p className="text-sm text-red-500">{error} <button className="underline" onClick={load}>تلاش مجدد</button></p>}

      {!loading && (
        <>
          <Card>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/10">
                <Star className="h-8 w-8 text-amber-500" />
              </div>
              <div className="flex-1">
                <p className="text-3xl font-black">{avg}</p>
                <p className="text-sm text-muted-foreground">میانگین کلی</p>
                <p className="text-xs text-muted-foreground">{responses.length} پاسخ</p>
              </div>
            </CardContent>
          </Card>

          {topics.length > 0 && (
            <Card>
              <CardContent className="p-4 space-y-2">
                <h3 className="font-bold">موضوعات</h3>
                <ul className="space-y-1 text-sm">
                  {topics.map((t) => <li key={t.id}>• {t.title}</li>)}
                </ul>
              </CardContent>
            </Card>
          )}

          <div className="flex gap-2">
            <button onClick={() => setTab('results')} className={`px-4 py-2 rounded-full text-sm ${tab === 'results' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>نتایج</button>
            <button onClick={() => setTab('responses')} className={`px-4 py-2 rounded-full text-sm ${tab === 'responses' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>پاسخ‌ها</button>
          </div>

          {tab === 'responses' && (
            <div className="space-y-2">
              {responses.map((r) => (
                <Card key={r.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Users className="h-4 w-4 text-muted-foreground" />
                      <span className="font-bold text-sm">{r.personName}</span>
                      <span className="text-xs text-muted-foreground mr-auto">{new Date(r.submittedAt).toLocaleDateString('fa-IR')}</span>
                    </div>
                    <div className="text-xs text-muted-foreground space-y-1">
                      {r.overallScore !== null && <p>امتیاز کلی: {r.overallScore}</p>}
                      {r.npsScore !== null && <p>NPS: {r.npsScore}</p>}
                      {r.wouldReturn !== null && <p>بازگشت مجدد: {r.wouldReturn ? 'بله' : 'خیر'}</p>}
                      {r.comment && <p className="mt-1">{r.comment}</p>}
                    </div>
                  </CardContent>
                </Card>
              ))}
              {responses.length === 0 && <p className="text-center text-sm text-muted-foreground py-6">پاسخی یافت نشد.</p>}
            </div>
          )}
        </>
      )}
    </div>
  )
}