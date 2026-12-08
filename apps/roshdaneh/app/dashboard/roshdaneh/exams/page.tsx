'use client'

import { useState } from 'react'
import { Card, CardContent, Button } from '@atlas/ui'
import { kExam } from '@/lib/roshdaneh-catalog'

export default function ExamsPage() {
  const [answers, setAnswers] = useState<number[]>([])
  const [submitted, setSubmitted] = useState(false)

  const score = kExam.questions.reduce(
    (acc, q, i) => acc + (answers[i] === q.correct ? 1 : 0),
    0,
  )

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <h1 className="text-xl font-black">{kExam.title}</h1>
      <p className="text-sm text-muted-foreground">
        {kExam.club} • {kExam.minutes} دقیقه
      </p>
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
          <CardContent className="p-4 text-center">
            <p className="text-lg font-bold">
              نمره: {score} / {kExam.questions.length}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}