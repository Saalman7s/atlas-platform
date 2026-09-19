'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Card, CardContent, CardHeader, CardTitle, Badge, Button, KeenIcon,
  Tabs, TabsList, TabsTrigger,
} from '@atlas/ui'
import { toJalaliDateTime } from '@atlas/persian-date'
import { getJalaliMonthGrid, jalaliDayOfMonth, shiftJalaliMonth, JALALI_MONTH_NAMES } from '@/lib/calendar/jalali-grid'
// فقط type — @/lib/db هرگز نباید از این کامپوننت 'use client' وارد شود (تله‌ی مستندشده‌ی
// spec: آن ماژول PrismaPg را نمونه‌سازی می‌کند و pg را به باندل کلاینت می‌کشد). lib/calendar/types.ts
// خودش هیچ importی از @/lib/db ندارد، پس این خط ایمن است.
import type { CalendarEvent } from '@/lib/calendar/types'

const WEEKDAYS = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه']

const KIND_META: Record<CalendarEvent['kind'], { label: string; className: string }> = {
  session: { label: 'جلسه دادگاه', className: 'bg-primary/10 text-primary border-primary/20' },
  deadline: { label: 'مهلت پرونده', className: 'bg-destructive/10 text-destructive border-destructive/20' },
  task: { label: 'اقدام', className: 'bg-[var(--color-warning-soft,var(--color-yellow-50))] dark:bg-[var(--color-warning-soft,var(--color-yellow-950))] text-[var(--color-warning-accent,var(--color-yellow-600))] border-[var(--color-warning-soft,var(--color-yellow-200))] dark:border-[var(--color-warning-soft,var(--color-yellow-900))]' },
}

function toFa(n: number | string) {
  return String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
}

export function CalendarPanel({
  initialEvents,
  initialJalaliYear,
  initialJalaliMonth,
}: {
  initialEvents: CalendarEvent[]
  initialJalaliYear: number
  initialJalaliMonth: number
}) {
  const router = useRouter()
  const [view, setView] = useState<'month' | 'week'>('month')
  const [jYear, setJYear] = useState(initialJalaliYear)
  const [jMonth, setJMonth] = useState(initialJalaliMonth)
  const [events, setEvents] = useState(initialEvents)
  const [loading, setLoading] = useState(false)

  const todayDay = useMemo(() => jalaliDayOfMonth(new Date()), [])
  const isCurrentMonth = jYear === initialJalaliYear && jMonth === initialJalaliMonth
  const [selectedDay, setSelectedDay] = useState<number>(() => (isCurrentMonth ? todayDay : 1))

  const { monthLength, firstWeekday } = useMemo(() => getJalaliMonthGrid(jYear, jMonth), [jYear, jMonth])

  // ماه اولیه همراه صفحه از سرور آمده (page.tsx) — فقط وقتی کاربر ماه را عوض می‌کند دوباره بگیر
  useEffect(() => {
    if (jYear === initialJalaliYear && jMonth === initialJalaliMonth) {
      setEvents(initialEvents)
      return
    }
    let cancelled = false
    setLoading(true)
    fetch(`/api/calendar?year=${jYear}&month=${jMonth}`)
      .then((res) => res.json())
      .then((json) => {
        if (!cancelled && json.success) setEvents(json.events)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jYear, jMonth])

  function goToMonth(delta: number) {
    const { year, month } = shiftJalaliMonth(jYear, jMonth, delta)
    setJYear(year)
    setJMonth(month)
    setSelectedDay(1)
  }

  const eventsByDay = useMemo(() => {
    const map = new Map<number, CalendarEvent[]>()
    for (const e of events) {
      const day = jalaliDayOfMonth(new Date(e.date))
      map.set(day, [...(map.get(day) ?? []), e])
    }
    return map
  }, [events])

  const weekDays = useMemo(() => {
    const start = Math.max(1, selectedDay - ((selectedDay + firstWeekday - 1) % 7))
    return Array.from({ length: 7 }, (_, i) => start + i).filter((d) => d <= monthLength)
  }, [selectedDay, firstWeekday, monthLength])

  const dayEvents = eventsByDay.get(selectedDay) ?? []

  function goToCase(caseId: string | null) {
    if (caseId) router.push(`/dashboard/cases/${caseId}`)
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between gap-3">
            <CardTitle className="flex items-center gap-2">
              <KeenIcon icon="calendar" className="text-base" />
              {JALALI_MONTH_NAMES[jMonth - 1]} {toFa(jYear)}
              {loading && <span className="text-xs font-normal text-muted-foreground">در حال بارگذاری…</span>}
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button size="icon" variant="ghost" aria-label="ماه بعد" onClick={() => goToMonth(1)}>
                <KeenIcon icon="arrow-left" className="rotate-180" />
              </Button>
              <Button size="icon" variant="ghost" aria-label="ماه قبل" onClick={() => goToMonth(-1)}>
                <KeenIcon icon="arrow-left" />
              </Button>
              <Tabs value={view} onValueChange={(v) => setView(v as 'month' | 'week')}>
                <TabsList size="sm">
                  <TabsTrigger value="month">ماهانه</TabsTrigger>
                  <TabsTrigger value="week">هفتگی</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-muted-foreground mb-1">
              {WEEKDAYS.map((d) => <div key={d} className="py-1">{d}</div>)}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {view === 'month' && Array.from({ length: firstWeekday }).map((_, i) => <div key={`pad-${i}`} />)}
              {(view === 'month' ? Array.from({ length: monthLength }, (_, i) => i + 1) : weekDays).map((day) => {
                const evts = eventsByDay.get(day) ?? []
                const active = day === selectedDay
                return (
                  <button
                    key={day}
                    onClick={() => setSelectedDay(day)}
                    className={`min-h-[74px] rounded-lg border p-1.5 text-start transition-colors ${
                      active ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/50'
                    }`}
                  >
                    <span className={`text-xs font-medium ${active ? 'text-primary' : 'text-foreground'}`}>{toFa(day)}</span>
                    <div className="mt-1 space-y-0.5">
                      {evts.slice(0, 2).map((e) => (
                        <div key={e.id} className={`truncate rounded border px-1 py-0.5 text-[10px] ${KIND_META[e.kind].className}`}>
                          {e.title}
                        </div>
                      ))}
                      {evts.length > 2 && <div className="text-[10px] text-muted-foreground">+{toFa(evts.length - 2)} مورد</div>}
                    </div>
                  </button>
                )
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{toFa(selectedDay)} {JALALI_MONTH_NAMES[jMonth - 1]} {toFa(jYear)}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {dayEvents.length === 0 && (
              <p className="text-sm text-muted-foreground">برای این روز رویدادی ثبت نشده است.</p>
            )}
            {dayEvents.map((e) => (
              <div
                key={e.id}
                onClick={() => goToCase(e.caseId)}
                className={`rounded-lg border border-border p-3 ${e.caseId ? 'cursor-pointer hover:bg-muted/50' : ''}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium">{e.title}</p>
                  <Badge variant="secondary" appearance="light" size="sm" className={KIND_META[e.kind].className}>
                    {KIND_META[e.kind].label}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{toJalaliDateTime(e.date)}</p>
                {e.caseNumber && <p className="mt-1 text-xs text-muted-foreground">پرونده: {e.caseNumber}</p>}
              </div>
            ))}
            <div className="pt-2 border-t border-border">
              <p className="mb-2 text-xs text-muted-foreground">راهنمای رنگ‌ها</p>
              <div className="flex flex-wrap gap-1.5">
                {Object.values(KIND_META).map((m) => (
                  <Badge key={m.label} variant="secondary" appearance="light" size="sm" className={m.className}>{m.label}</Badge>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
