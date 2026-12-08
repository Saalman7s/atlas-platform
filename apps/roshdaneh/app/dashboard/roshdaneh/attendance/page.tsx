'use client'

import { useState } from 'react'
import { Card, CardContent, Button } from '@atlas/ui'
import { Users, CheckCircle, XCircle, Clock, Send, ChevronLeft } from 'lucide-react'
import Link from 'next/link'

interface Member {
  id: string
  name: string
}

interface Cohort {
  id: string
  title: string
  members: Member[]
}

const cohorts: Cohort[] = [
  {
    id: 'c1',
    title: 'حلقهٔ مطالعاتی حرکت',
    members: [
      { id: 'm1', name: 'علی رضایی' },
      { id: 'm2', name: 'فاطمه محمدی' },
      { id: 'm3', name: 'حسین کریمی' },
      { id: 'm4', name: 'مریم احمدی' },
    ],
  },
  {
    id: 'c2',
    title: 'کلاس کتاب‌خوانی جوانه‌ها',
    members: [
      { id: 'm5', name: 'زهرا حسینی' },
      { id: 'm6', name: 'نرگس صادقی' },
    ],
  },
]

interface SessionResult {
  sessionId: string
  cohortTitle: string
  date: string
  marker: string
  rows: { name: string; status: string; lateMinutes?: number }[]
}

export default function AttendancePage() {
  const [selectedCohort, setSelectedCohort] = useState(cohorts[0].id)
  const [marks, setMarks] = useState<Record<string, string>>({})
  const [lateMinutes, setLateMinutes] = useState<Record<string, number>>({})
  const [sending, setSending] = useState(false)
  const [results, setResults] = useState<SessionResult[]>([])
  const [message, setMessage] = useState('')

  const cohort = cohorts.find((c) => c.id === selectedCohort)!

  const setMark = (id: string, value: string) => {
    setMarks((prev) => ({ ...prev, [id]: value }))
    if (value !== 'late') {
      setLateMinutes((prev) => {
        const next = { ...prev }
        delete next[id]
        return next
      })
    }
  }

  const submit = async () => {
    const roster = cohort.members
    if (roster.some((m) => !marks[m.id])) {
      setMessage('وضعیت همهٔ اعضای فهرست را مشخص کنید.')
      return
    }
    setSending(true)
    setMessage('')
    // Simulate submission
    await new Promise((r) => setTimeout(r, 500))
    const session: SessionResult = {
      sessionId: Date.now().toString(),
      cohortTitle: cohort.title,
      date: new Date().toLocaleDateString('fa-IR'),
      marker: 'شما',
      rows: roster.map((m) => ({
        name: m.name,
        status: marks[m.id],
        lateMinutes: marks[m.id] === 'late' ? lateMinutes[m.id] || 30 : undefined,
      })),
    }
    setResults((r) => [session, ...r])
    setMarks({})
    setLateMinutes({})
    setMessage('حضور و غیاب ثبت شد.')
    setSending(false)
  }

  const statusLabel = (status: string, late?: number) => {
    if (status === 'present') return 'حاضر'
    if (status === 'absent') return 'غایب'
    if (status === 'late') return `تأخیر ${late || 0} دقیقه‌ای`
    return status
  }

  const statusColor = (status: string) => {
    if (status === 'present') return 'text-emerald-500'
    if (status === 'absent') return 'text-red-500'
    return 'text-amber-500'
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">ثبت حضور و غیاب</h1>
      </div>

      <Card>
        <CardContent className="p-4 space-y-3">
          <h2 className="text-lg font-bold">ثبت حضور و غیاب</h2>
          <div>
            <label className="text-sm text-muted-foreground mb-1 block">فهرست مجاز شما</label>
            <select
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              value={selectedCohort}
              onChange={(e) => {
                setSelectedCohort(e.target.value)
                setMarks({})
                setLateMinutes({})
              }}
            >
              {cohorts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
            <p className="text-xs text-muted-foreground mt-1">
              فقط مسئول ثبت‌شدهٔ همین فهرست می‌تواند فرم را تکمیل کند.
            </p>
          </div>
        </CardContent>
      </Card>

      {cohort.members.length === 0 ? (
        <Card>
          <CardContent className="p-4 text-center text-sm text-muted-foreground">
            برای این فهرست هنوز متربیِ تأییدشده‌ای ثبت نشده است.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {cohort.members.map((m) => (
            <Card key={m.id}>
              <CardContent className="p-4 space-y-2">
                <p className="font-bold">{m.name}</p>
                <div className="flex gap-2">
                  {[
                    { value: 'present', label: 'حاضر', color: 'emerald' },
                    { value: 'absent', label: 'غایب', color: 'red' },
                    { value: 'late', label: 'با تأخیر', color: 'amber' },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => setMark(m.id, opt.value)}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                        marks[m.id] === opt.value
                          ? `bg-${opt.color}-500/20 border-${opt.color}-500 text-${opt.color}-500`
                          : 'border-border text-muted-foreground hover:bg-muted'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                {marks[m.id] === 'late' && (
                  <select
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm mt-2"
                    value={lateMinutes[m.id] || 30}
                    onChange={(e) =>
                      setLateMinutes((prev) => ({ ...prev, [m.id]: Number(e.target.value) }))
                    }
                  >
                    {[5, 10, 15, 20, 30, 45, 60, 90, 120].map((n) => (
                      <option key={n} value={n}>
                        {n} دقیقه
                      </option>
                    ))}
                  </select>
                )}
              </CardContent>
            </Card>
          ))}
          <Button className="w-full" onClick={submit} disabled={sending}>
            {sending ? 'در حال ثبت…' : 'ثبت نهایی فهرست'}
          </Button>
        </div>
      )}

      {message && (
        <Card>
          <CardContent className="p-3 text-center text-sm text-emerald-500">{message}</CardContent>
        </Card>
      )}

      {/* Results */}
      <div className="space-y-3">
        <h2 className="text-lg font-bold px-1">نتایج حضور و غیاب</h2>
        {results.length === 0 ? (
          <Card>
            <CardContent className="p-4 text-center text-sm text-muted-foreground">
              هنوز نتیجه‌ای ثبت نشده است.
            </CardContent>
          </Card>
        ) : (
          results.map((r) => (
            <Card key={r.sessionId}>
              <CardContent className="p-4 space-y-2">
                <p className="font-bold">{r.cohortTitle}</p>
                <p className="text-xs text-muted-foreground">
                  {r.date} • ثبت‌کننده: {r.marker}
                </p>
                <div className="border-t border-border pt-2 space-y-1">
                  {r.rows.map((row, i) => (
                    <div key={i} className="flex items-center justify-between text-sm">
                      <span>{row.name}</span>
                      <span className={`font-bold ${statusColor(row.status)}`}>
                        {statusLabel(row.status, row.lateMinutes)}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}
