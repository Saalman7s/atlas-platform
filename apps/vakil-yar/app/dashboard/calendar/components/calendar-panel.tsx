'use client'

import { useMemo, useState } from 'react'
import {
  Card, CardContent, CardHeader, CardTitle, Badge, Button, KeenIcon,
  Tabs, TabsList, TabsTrigger, SampleDataNotice, comingSoonToast,
} from '@atlas/ui'
import { sampleCalendarEvents, type SampleEvent } from '@/lib/sample-data'

const WEEKDAYS = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه']
const MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند']

const KIND_META: Record<SampleEvent['kind'], { label: string; className: string }> = {
  session: { label: 'جلسه دادگاه', className: 'bg-primary/10 text-primary border-primary/20' },
  deadline: { label: 'مهلت قانونی', className: 'bg-destructive/10 text-destructive border-destructive/20' },
  task: { label: 'اقدام', className: 'bg-[var(--color-warning-soft,var(--color-yellow-50))] dark:bg-[var(--color-warning-soft,var(--color-yellow-950))] text-[var(--color-warning-accent,var(--color-yellow-600))] border-[var(--color-warning-soft,var(--color-yellow-200))] dark:border-[var(--color-warning-soft,var(--color-yellow-900))]' },
  appointment: { label: 'نوبت مشاوره', className: 'bg-[var(--color-success-soft,var(--color-green-50))] dark:bg-[var(--color-success-soft,var(--color-green-950))] text-[var(--color-success-accent,var(--color-green-600))] border-[var(--color-success-soft,var(--color-green-200))] dark:border-[var(--color-success-soft,var(--color-green-900))]' },
}

function toFa(n: number | string) {
  return String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
}

export function CalendarPanel() {
  const [view, setView] = useState<'month' | 'week'>('month')
  const [selectedDay, setSelectedDay] = useState<number>(12)

  // شهریور ۱۴۰۵ — ۳۱ روز، اول ماه روز سه‌شنبه (اندیس ۳ از شنبه)
  const monthLength = 31
  const firstWeekday = 3

  const eventsByDay = useMemo(() => {
    const map = new Map<number, SampleEvent[]>()
    for (const e of sampleCalendarEvents) {
      map.set(e.day, [...(map.get(e.day) ?? []), e])
    }
    return map
  }, [])

  const weekDays = useMemo(() => {
    const start = Math.max(1, selectedDay - ((selectedDay + firstWeekday - 1) % 7))
    return Array.from({ length: 7 }, (_, i) => start + i).filter((d) => d <= monthLength)
  }, [selectedDay])

  const dayEvents = eventsByDay.get(selectedDay) ?? []

  return (
    <div className="space-y-5">
      <SampleDataNotice />

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between gap-3">
            <CardTitle className="flex items-center gap-2">
              <KeenIcon icon="calendar" className="text-base" />
              {MONTHS[5]} ۱۴۰۵
            </CardTitle>
            <div className="flex items-center gap-2">
              <Tabs value={view} onValueChange={(v) => setView(v as 'month' | 'week')}>
                <TabsList size="sm">
                  <TabsTrigger value="month">ماهانه</TabsTrigger>
                  <TabsTrigger value="week">هفتگی</TabsTrigger>
                </TabsList>
              </Tabs>
              <Button size="sm" variant="outline" onClick={() => comingSoonToast('ثبت رویداد جدید')}>
                <KeenIcon icon="plus" /> رویداد
              </Button>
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
                      {evts.slice(0, 2).map((e, i) => (
                        <div key={i} className={`truncate rounded border px-1 py-0.5 text-[10px] ${KIND_META[e.kind].className}`}>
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
            <CardTitle>{toFa(selectedDay)} {MONTHS[5]} ۱۴۰۵</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {dayEvents.length === 0 && (
              <p className="text-sm text-muted-foreground">برای این روز رویدادی ثبت نشده است.</p>
            )}
            {dayEvents.map((e, i) => (
              <div key={i} className="rounded-lg border border-border p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium">{e.title}</p>
                  <Badge variant="secondary" appearance="light" size="sm" className={KIND_META[e.kind].className}>
                    {KIND_META[e.kind].label}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{e.time}</p>
                {e.caseRef && <p className="mt-1 text-xs text-muted-foreground">پرونده: {e.caseRef}</p>}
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
