'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent } from '@atlas/ui'
import { ClipboardList, ChevronLeft, Star, BarChart3, Users } from 'lucide-react'

interface SurveyQuestion {
  id: string
  question: string
  avgScore: number
  responses: number
  distribution: number[]
}

interface SurveyResponse {
  id: string
  respondent: string
  date: string
  scores: Record<string, number>
}

const questions: SurveyQuestion[] = [
  { id: '1', question: 'کیفیت غذا', avgScore: 4.2, responses: 45, distribution: [2, 3, 5, 15, 20] },
  { id: '2', question: 'نظافت محیط', avgScore: 4.5, responses: 45, distribution: [1, 1, 3, 12, 28] },
  { id: '3', question: 'برنامه‌های تربیتی', avgScore: 4.8, responses: 42, distribution: [0, 1, 2, 5, 34] },
  { id: '4', question: 'امکانات اسکان', avgScore: 3.9, responses: 45, distribution: [3, 5, 8, 18, 11] },
  { id: '5', question: 'رفتار خادم‌ها', avgScore: 4.7, responses: 44, distribution: [0, 1, 2, 8, 33] },
]

export default function SurveyPage() {
  const [tab, setTab] = useState<'results' | 'responses'>('results')

  const overallAvg = (questions.reduce((s, q) => s + q.avgScore, 0) / questions.length).toFixed(1)
  const totalResponses = questions[0].responses

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">نظرسنجی</h1>
      </div>

      {/* Overall */}
      <Card>
        <CardContent className="flex items-center gap-4 p-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/10">
            <Star className="h-8 w-8 text-amber-500" />
          </div>
          <div className="flex-1">
            <p className="text-3xl font-black">{overallAvg}</p>
            <p className="text-sm text-muted-foreground">میانگین کلی</p>
            <p className="text-xs text-muted-foreground">{totalResponses} پاسخ</p>
          </div>
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star key={s} className={`h-5 w-5 ${s <= Math.round(parseFloat(overallAvg)) ? 'text-amber-500 fill-amber-500' : 'text-muted-foreground'}`} />
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <div className="flex gap-2">
        <button onClick={() => setTab('results')} className={`px-4 py-2 rounded-full text-sm ${tab === 'results' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
          نتایج
        </button>
        <button onClick={() => setTab('responses')} className={`px-4 py-2 rounded-full text-sm ${tab === 'responses' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
          پاسخ‌ها
        </button>
      </div>

      {tab === 'results' ? (
        <div className="space-y-3">
          {questions.map((q) => (
            <Card key={q.id}>
              <CardContent className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold">{q.question}</h3>
                  <div className="flex items-center gap-1">
                    <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                    <span className="font-bold">{q.avgScore}</span>
                  </div>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div className="bg-amber-500 h-2 rounded-full" style={{ width: `${(q.avgScore / 5) * 100}%` }} />
                </div>
                <div className="flex gap-1 mt-2">
                  {q.distribution.map((d, i) => (
                    <div key={i} className="flex-1 text-center">
                      <div className="bg-muted rounded h-8 flex items-end justify-center overflow-hidden">
                        <div
                          className="w-full bg-amber-500/60 rounded-t"
                          style={{ height: `${(d / Math.max(...q.distribution)) * 100}%` }}
                        />
                      </div>
                      <span className="text-xs text-muted-foreground">{i + 1}</span>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">{q.responses} پاسخ</p>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Users className="h-4 w-4 text-muted-foreground" />
                  <span className="font-bold text-sm">پاسخ‌دهنده {i}</span>
                  <span className="text-xs text-muted-foreground mr-auto">۱۶ تیر</span>
                </div>
                <div className="grid grid-cols-2 gap-1 text-xs text-muted-foreground">
                  {questions.slice(0, 4).map((q) => (
                    <div key={q.id} className="flex justify-between">
                      <span>{q.question}</span>
                      <span className="font-bold">{Math.ceil(Math.random() * 5)}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
