// Source: apps/mizban/app/hosting/register/[tenantSlug]/_components/register-panel.tsx (آداپته برای نظرسنجی)
'use client'

import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { Alert, AlertTitle, AlertDescription } from '@atlas/ui'
import { Card, CardContent, CardHeader, CardHeading, CardTitle } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Textarea } from '@atlas/ui'
import { Switch, SwitchWrapper } from '@atlas/ui'
import { nationalCodeSchema } from '@/bonyad/lib/hosting/validations/reception'

type Topic = { id: string; title: string; parentTitle: string | null }
type PersonInfo = { firstName: string; lastName: string; groupCode: number }

function StarRating({ value, onChange, max = 5 }: { value: number; onChange: (v: number) => void; max?: number }) {
  return (
    <div className="flex items-center gap-1" dir="ltr">
      {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          className={`size-8 rounded-md border text-sm font-medium ${n <= value ? 'bg-primary text-primary-foreground border-primary' : 'border-border text-muted-foreground'}`}
        >
          {n}
        </button>
      ))}
    </div>
  )
}

export function SurveyPanel({ tenantSlug, refCode, eventSlug }: { tenantSlug: string; refCode?: string; eventSlug?: string }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [nationalCode, setNationalCode] = useState('')
  const [inputError, setInputError] = useState<string | null>(null)
  const [checking, setChecking] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [eventId, setEventId] = useState<string | null>(null)
  const [person, setPerson] = useState<PersonInfo | null>(null)
  const [topics, setTopics] = useState<Topic[]>([])
  const [scores, setScores] = useState<Record<string, number>>({})
  const [overallScore, setOverallScore] = useState(0)
  const [npsScore, setNpsScore] = useState(5)
  const [wouldReturn, setWouldReturn] = useState(true)
  const [howHeard, setHowHeard] = useState('')
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)

  async function handleCheck() {
    const parsed = nationalCodeSchema.safeParse(nationalCode)
    if (!parsed.success) {
      setInputError(parsed.error.issues[0]?.message ?? 'کد ملی نامعتبر است')
      return
    }
    setInputError(null)
    setChecking(true)
    setNotice(null)
    try {
      const res = await fetch(`/api/hosting/public/survey/${tenantSlug}/lookup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nationalCode: parsed.data, ref: refCode, eventSlug }),
      })
      const json = await res.json()
      if (!res.ok) {
        setNotice(json.error || 'خطا در بررسی کد ملی')
        return
      }
      if (json.data.alreadySubmitted) {
        setNotice('قبلاً برای این دوره نظرسنجی ثبت کرده‌اید')
        return
      }
      setEventId(json.data.eventId)
      setPerson(json.data.person)
      setTopics(json.data.topics)
    } finally {
      setChecking(false)
    }
  }

  async function onSubmit() {
    if (!eventId) return
    setSubmitting(true)
    try {
      const res = await fetch(`/api/hosting/public/survey/${tenantSlug}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nationalCode,
          ref: refCode,
          eventSlug,
          overallScore,
          npsScore,
          wouldReturn,
          howHeard,
          comment,
          answers: topics.map((t) => ({ topicId: t.id, score: scores[t.id] ?? 3 })),
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        toast.error(json.error || 'خطا در ثبت نظرسنجی')
        return
      }
      setSuccess(true)
    } finally {
      setSubmitting(false)
    }
  }

  if (success) {
    return (
      <Alert variant="success">
        <AlertTitle>سپاس از شما</AlertTitle>
        <AlertDescription>نظرسنجی شما با موفقیت ثبت شد.</AlertDescription>
      </Alert>
    )
  }

  const groupedTopics = topics.reduce<Record<string, Topic[]>>((acc, t) => {
    const key = t.parentTitle ?? 'سایر'
    acc[key] = acc[key] ?? []
    acc[key].push(t)
    return acc
  }, {})

  return (
    <div className="space-y-5">
      {!person && (
        <Card>
          <CardHeader>
            <CardHeading>
              <CardTitle>کد ملی</CardTitle>
            </CardHeading>
          </CardHeader>
          <CardContent>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Input
                  ref={inputRef}
                  autoFocus
                  inputMode="numeric"
                  maxLength={10}
                  dir="ltr"
                  placeholder="کد ملی ۱۰ رقمی"
                  value={nationalCode}
                  onChange={(e) => setNationalCode(e.target.value.replace(/\D/g, ''))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleCheck()
                    }
                  }}
                />
                <Button type="button" variant="primary" disabled={checking} onClick={handleCheck}>
                  {checking ? 'در حال بررسی...' : 'ادامه'}
                </Button>
              </div>
              {inputError && <p className="text-destructive text-xs mt-1">{inputError}</p>}
            </div>
          </CardContent>
        </Card>
      )}

      {notice && (
        <Alert variant="warning">
          <AlertTitle>توجه</AlertTitle>
          <AlertDescription>{notice}</AlertDescription>
        </Alert>
      )}

      {person && (
        <div className="space-y-5">
          <Alert variant="info">
            <AlertTitle>{person.firstName} {person.lastName}</AlertTitle>
            <AlertDescription>گروه شماره {person.groupCode}</AlertDescription>
          </Alert>

          {Object.entries(groupedTopics).map(([parentTitle, items]) => (
            <Card key={parentTitle}>
              <CardHeader>
                <CardHeading>
                  <CardTitle>{parentTitle}</CardTitle>
                </CardHeading>
              </CardHeader>
              <CardContent className="space-y-4">
                {items.map((topic) => (
                  <div key={topic.id} className="flex items-center justify-between gap-3">
                    <Label>{topic.title}</Label>
                    <StarRating value={scores[topic.id] ?? 0} onChange={(v) => setScores((s) => ({ ...s, [topic.id]: v }))} />
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}

          <Card>
            <CardHeader>
              <CardHeading>
                <CardTitle>رضایت کلی</CardTitle>
              </CardHeading>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <Label>رضایت کلی از دوره</Label>
                <StarRating value={overallScore} onChange={setOverallScore} />
              </div>
              <div className="space-y-1.5">
                <Label>چقدر این مجموعه را به دیگران پیشنهاد می‌دهید؟ (۰ تا ۱۰)</Label>
                <Input type="number" min={0} max={10} dir="ltr" value={npsScore} onChange={(e) => setNpsScore(Number(e.target.value))} />
              </div>
              <div className="flex items-center justify-between">
                <Label>باز هم می‌آیید؟</Label>
                <SwitchWrapper>
                  <Switch checked={wouldReturn} onCheckedChange={setWouldReturn} />
                </SwitchWrapper>
              </div>
              <div className="space-y-1.5">
                <Label>چطور با ما آشنا شدید؟</Label>
                <Input value={howHeard} onChange={(e) => setHowHeard(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>نظر شما برای بهترشدن</Label>
                <Textarea rows={4} value={comment} onChange={(e) => setComment(e.target.value)} />
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button type="button" variant="primary" disabled={submitting} onClick={onSubmit}>
              {submitting ? 'در حال ثبت...' : 'ثبت نظرسنجی'}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
