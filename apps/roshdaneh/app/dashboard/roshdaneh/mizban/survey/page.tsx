'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent } from '@atlas/ui'
import { ClipboardList, ChevronLeft, Star } from 'lucide-react'

interface SurveyResult {
  question: string
  avgScore: number
  responses: number
}

const results: SurveyResult[] = [
  { question: 'کیفیت غذا', avgScore: 4.2, responses: 45 },
  { question: 'نظافت محیط', avgScore: 4.5, responses: 45 },
  { question: 'برنامه‌های تربیتی', avgScore: 4.8, responses: 42 },
  { question: 'امکانات اسکان', avgScore: 3.9, responses: 45 },
  { question: 'رفتار خادم‌ها', avgScore: 4.7, responses: 44 },
]

export default function SurveyPage() {
  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">نظرسنجی</h1>
      </div>

      <p className="text-sm text-muted-foreground">نتایج نظرسنجی میهمانان به تفکیک دوره</p>

      <div className="space-y-3">
        {results.map((r, i) => (
          <Card key={i}>
            <CardContent className="p-4 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-bold">{r.question}</h3>
                <div className="flex items-center gap-1">
                  <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                  <span className="font-bold">{r.avgScore}</span>
                </div>
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div
                  className="bg-amber-500 h-2 rounded-full"
                  style={{ width: `${(r.avgScore / 5) * 100}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground">{r.responses} پاسخ</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
