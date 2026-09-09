'use client'

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Badge,
  Button,
  KeenIcon,
  SampleDataNotice,
  ComingSoonBadge,
  comingSoonToast,
  StatTile,
} from '@atlas/ui'
import { sampleDailyPlan } from '@/lib/sample-data'

const KIND_TONE: Record<string, string> = {
  'جلسه': 'bg-primary/10 text-primary border-primary/20',
  'مهلت': 'bg-destructive/10 text-destructive border-destructive/20',
  'اقدام': 'bg-[var(--color-warning-soft,var(--color-yellow-50))] dark:bg-[var(--color-warning-soft,var(--color-yellow-950))] text-[var(--color-warning-accent,var(--color-yellow-600))] border-[var(--color-warning-soft,var(--color-yellow-200))] dark:border-[var(--color-warning-soft,var(--color-yellow-900))]',
  'نوبت': 'bg-[var(--color-success-soft,var(--color-green-50))] dark:bg-[var(--color-success-soft,var(--color-green-950))] text-[var(--color-success-accent,var(--color-green-600))] border-[var(--color-success-soft,var(--color-green-200))] dark:border-[var(--color-success-soft,var(--color-green-900))]',
}

export function AssistantPanel({ userName }: { userName: string }) {
  return (
    <div className="space-y-5">
      <SampleDataNotice />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="جلسات امروز" value="۲" />
        <StatTile label="مهلت‌های تا ۷ روز آینده" value="۳" tone="warning" />
        <StatTile label="اقدامات عقب‌افتاده" value="۲" tone="danger" />
        <StatTile label="نوبت‌های مشاوره" value="۱" tone="success" />
      </div>

      <Card className="border-primary/25 bg-primary/[0.03]">
        <CardHeader className="flex-row items-start justify-between gap-3">
          <CardTitle className="flex items-center gap-2">
            <KeenIcon icon="flash" className="text-base text-primary" />
            جمع‌بندی امروز برای {userName}
          </CardTitle>
          <Badge variant="primary" appearance="light" size="sm">دستیار هوشمند</Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm leading-7 text-foreground">{sampleDailyPlan.summary}</p>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>تحلیل زبانی با مدل هوش مصنوعی · بدون کلید سرویس، همین برنامه به‌صورت قاعده‌محور تولید می‌شود</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>ترتیب پیشنهادی امروز</CardTitle>
          <Button size="sm" variant="outline" onClick={() => comingSoonToast('بازتولید برنامه')}>
            <KeenIcon icon="arrows-circle" /> بازتولید
          </Button>
        </CardHeader>
        <CardContent className="space-y-2">
          {sampleDailyPlan.items.map((it, i) => (
            <div key={i} className="flex items-center gap-3 rounded-lg border border-border p-3">
              <span className="w-14 shrink-0 text-sm font-medium text-muted-foreground">{it.time}</span>
              <p className="grow text-sm">{it.title}</p>
              <span className={`shrink-0 rounded border px-2 py-0.5 text-[11px] ${KIND_TONE[it.kind] ?? ''}`}>{it.kind}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="border-dashed">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 py-5">
          <div>
            <p className="flex items-center gap-2 text-sm font-medium">
              تحلیل هوشمند پرونده و پیش‌نویس لایحه
              <ComingSoonBadge expectedSprint="۲" />
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              خلاصه‌سازی سوابق پرونده، پیشنهاد استناد قانونی و تولید پیش‌نویس لایحه
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={() => comingSoonToast('تحلیل هوشمند پرونده', 2)}>
            اطلاعات بیشتر
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
