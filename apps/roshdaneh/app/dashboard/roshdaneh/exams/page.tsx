'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, Button } from '@atlas/ui'
import { kExam } from '@/lib/roshdaneh-catalog'
import { Clock, ChevronLeft } from 'lucide-react'
import Link from 'next/link'

export default function ExamsPage() {
  const [answers, setAnswers] = useState<number[]>([])
  const [submitted, setSubmitted] = useState(false)
  const [timeLeft, setTimeLeft] = useState(kExam.minutes * 60)

  useEffect(() => {
    if (submitted) return
    const timer = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          setSubmitted(true)
          return 0
        }
        return t - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [submitted])

  const score = kExam.questions.reduce(
    (acc, q, i) => acc + (answers[i] === q.correct ? 1 : 0),
    0,
  )

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return `${m}:${sec.toString().padStart(2, '0')}`
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">{kExam.title}</h1>
      </div>
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {kExam.club} • {kExam.minutes} دقیقه
        </p>
        <div className="flex items-center gap-1 text-sm font-bold text-amber-500">
          <Clock className="h-4 w-4" />
          {formatTime(timeLeft)}
        </div>
      </div>
      {kExam.questions.map((q, qi) => (
        <Card key={qi}>
          <CardContent className="p-4 space-y-3">
            <p className="font-bold">
              {qi + 1}. {q.text}
            </p>
            <div className="space-y-2">
              {q.options.map((opt, oi) => {
                const selected = answers[qi] === oi
                const correct = submitted && oi === q.correct
                const wrong = submitted && selected && oi !== q.correct
                return (
                  <button
                    key={oi}
                    disabled={submitted}
                    onClick={() =>
                      setAnswers((a) => {
                        const next = [...a]
                        next[qi] = oi
                        return next
                      })
                    }
                    className={`w-full text-right rounded-lg border px-3 py-2 text-sm transition-colors ${
                      correct
                        ? 'border-emerald-500 bg-emerald-500/10'
                        : wrong
                          ? 'border-red-500 bg-red-500/10'
                          : selected
                            ? 'border-primary bg-primary/10'
                            : 'border-border hover:bg-muted'
                    }`}
                  >
                    {opt}
                  </button>
                )
              })}
            </div>
          </CardContent>
        </Card>
      ))}
      {!submitted ? (
        <Button
          className="w-full"
          onClick={() => setSubmitted(true)}
          disabled={answers.length < kExam.questions.length}
        >
          ثبت پاسخ‌ها
        </Button>
      ) : (
        <Card>
          <CardContent className="p-4 text-center space-y-2">
            <p className="text-lg font-bold">
              نمره: {score} / {kExam.questions.length}
            </p>
            <p className="text-sm text-muted-foreground">
              {score === kExam.questions.length
                ? 'عالی! همهٔ پاسخ‌ها درست بود.'
                : score >= kExam.questions.length / 2
                  ? 'خوب بود، ادامه بده!'
                  : 'نیاز به مطالعهٔ بیشتر داری.'}
            </p>
            <Button variant="secondary" onClick={() => { setSubmitted(false); setAnswers([]); setTimeLeft(kExam.minutes * 60) }}>
              تلاش دوباره
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
