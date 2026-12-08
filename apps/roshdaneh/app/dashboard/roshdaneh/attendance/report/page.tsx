'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { ChevronLeft, BarChart3, Download, Calendar, Users } from 'lucide-react'

interface AttendanceRecord {
  cohort: string
  date: string
  total: number
  present: number
  absent: number
  late: number
}

const sampleRecords: AttendanceRecord[] = [
  { cohort: 'حلقهٔ مطالعاتی حرکت', date: '۱۶ تیر ۱۴۰۴', total: 4, present: 3, absent: 1, late: 0 },
  { cohort: 'کلاس کتاب‌خوانی جوانه‌ها', date: '۱۵ تیر ۱۴۰۴', total: 2, present: 2, absent: 0, late: 0 },
  { cohort: 'حلقهٔ مطالعاتی حرکت', date: '۱۴ تیر ۱۴۰۴', total: 4, present: 2, absent: 1, late: 1 },
  { cohort: 'کلاس کتاب‌خوانی جوانه‌ها', date: '۱۳ تیر ۱۴۰۴', total: 2, present: 1, absent: 0, late: 1 },
]

export default function AttendanceReportPage() {
  const [records] = useState<AttendanceRecord[]>(sampleRecords)
  const [filterCohort, setFilterCohort] = useState('')

  const filtered = filterCohort ? records.filter((r) => r.cohort === filterCohort) : records
  const cohorts = Array.from(new Set(records.map((r) => r.cohort)))

  const totalPresent = filtered.reduce((a, r) => a + r.present, 0)
  const totalAbsent = filtered.reduce((a, r) => a + r.absent, 0)
  const totalLate = filtered.reduce((a, r) => a + r.late, 0)
  const totalAll = filtered.reduce((a, r) => a + r.total, 0)

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/attendance" className="text-muted-foreground"><ChevronLeft className="h-5 w-5" /></Link>
        <h1 className="text-xl font-black">کارنامهٔ حضور و غیاب</h1>
        <BarChart3 className="h-5 w-5 text-primary" />
      </div>

      <div className="grid grid-cols-4 gap-2">
        <Card><CardContent className="p-3 text-center"><p className="text-lg font-black">{totalAll}</p><p className="text-xs text-muted-foreground">کل</p></CardContent></Card>
        <Card><CardContent className="p-3 text-center"><p className="text-lg font-black text-emerald-500">{totalPresent}</p><p className="text-xs text-muted-foreground">حاضر</p></CardContent></Card>
        <Card><CardContent className="p-3 text-center"><p className="text-lg font-black text-red-500">{totalAbsent}</p><p className="text-xs text-muted-foreground">غایب</p></CardContent></Card>
        <Card><CardContent className="p-3 text-center"><p className="text-lg font-black text-amber-500">{totalLate}</p><p className="text-xs text-muted-foreground">تأخیر</p></CardContent></Card>
      </div>

      <select value={filterCohort} onChange={(e) => setFilterCohort(e.target.value)} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm">
        <option value="">همهٔ فهرست‌ها</option>
        {cohorts.map((c) => <option key={c} value={c}>{c}</option>)}
      </select>

      <div className="space-y-2">
        {filtered.map((r, i) => (
          <Card key={i}>
            <CardContent className="p-4 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold">{r.cohort}</p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1"><Calendar className="h-3 w-3" /> {r.date}</p>
                </div>
                <Button size="sm" variant="outline"><Download className="h-4 w-4" /></Button>
              </div>
              <div className="flex gap-3 text-xs">
                <span className="text-emerald-500">حاضر: {r.present}</span>
                <span className="text-red-500">غایب: {r.absent}</span>
                <span className="text-amber-500">تأخیر: {r.late}</span>
                <span className="text-muted-foreground">کل: {r.total}</span>
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div className="h-2 rounded-full bg-emerald-500" style={{ width: `${(r.present / r.total) * 100}%` }} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
