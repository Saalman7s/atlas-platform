'use client'

import { useMemo, useState } from 'react'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Badge,
  Button,
  Checkbox,
  Progress,
  KeenIcon,
  SampleDataNotice,
  comingSoonToast,
  StatTile,
} from '@atlas/ui'
import { sampleChecklist } from '@/lib/sample-data'

const toFa = (n: number | string) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])

export function ChecklistPanel() {
  const [items, setItems] = useState(sampleChecklist)

  // درصد پیشرفت = تیک‌خورده / کل
  // درصد عقب‌ماندگی = درصد زمان سپری‌شده از دوره منهای درصد پیشرفت (اگر منفی شد یعنی جلوتریم → صفر)
  const { progress, elapsed, lag, doneCount, overdueCount } = useMemo(() => {
    const total = items.length
    const done = items.filter((i) => i.done).length
    const p = total ? Math.round((done / total) * 100) : 0
    const elapsedPct = 68 // نمونه: ۶۸٪ از دوره‌ی تعریف‌شده سپری شده
    return {
      progress: p,
      elapsed: elapsedPct,
      lag: Math.max(0, elapsedPct - p),
      doneCount: done,
      overdueCount: items.filter((i) => !i.done && i.overdue).length,
    }
  }, [items])

  return (
    <div className="space-y-5">
      <SampleDataNotice />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="درصد پیشرفت" value={`٪${toFa(progress)}`} hint={`${toFa(doneCount)} از ${toFa(items.length)} اقدام`} tone="success" />
        <StatTile label="درصد زمان سپری‌شده" value={`٪${toFa(elapsed)}`} hint="از دوره‌ی تعریف‌شده" />
        <StatTile label="درصد عقب‌ماندگی" value={`٪${toFa(lag)}`} tone={lag > 20 ? 'danger' : lag > 0 ? 'warning' : 'success'} hint="زمان سپری‌شده منهای پیشرفت" />
        <StatTile label="اقدامات گذشته از مهلت" value={toFa(overdueCount)} tone={overdueCount ? 'danger' : 'success'} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>پیشرفت کلی دوره</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <Progress value={progress} className="h-2.5" />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>پیشرفت: ٪{toFa(progress)}</span>
            <span>زمان سپری‌شده: ٪{toFa(elapsed)}</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>اقدامات</CardTitle>
          <Button size="sm" variant="outline" onClick={() => comingSoonToast('تعریف اقدام جدید')}>
            <KeenIcon icon="plus" /> اقدام جدید
          </Button>
        </CardHeader>
        <CardContent className="space-y-2">
          {items.map((item) => (
            <div
              key={item.id}
              className={`flex items-start gap-3 rounded-lg border p-3 ${
                item.overdue && !item.done ? 'border-destructive/30 bg-destructive/5' : 'border-border'
              }`}
            >
              <Checkbox
                checked={item.done}
                onCheckedChange={(v) =>
                  setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, done: !!v } : i)))
                }
                className="mt-0.5"
              />
              <div className="grow">
                <p className={`text-sm font-medium ${item.done ? 'line-through text-muted-foreground' : ''}`}>{item.title}</p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span>{item.assignee}</span>
                  <span>·</span>
                  <span>پرونده {item.caseRef}</span>
                  <span>·</span>
                  <span>مهلت: {item.due}</span>
                </div>
              </div>
              {item.done ? (
                <Badge variant="success" appearance="light" size="sm">انجام‌شده</Badge>
              ) : item.overdue ? (
                <Badge variant="destructive" appearance="light" size="sm">گذشته از مهلت</Badge>
              ) : (
                <Badge variant="secondary" appearance="light" size="sm">در انتظار</Badge>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
