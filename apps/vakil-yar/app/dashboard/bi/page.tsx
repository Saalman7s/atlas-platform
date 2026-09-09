import { requireAuth } from '@/lib/current-user'
import { ComingSoon, Card, CardContent, CardHeader, CardTitle, PageShell, StatTile } from '@atlas/ui'
import { biKpis } from '@/lib/sample-data'

export const metadata = { title: 'داشبورد تحلیلی' }

export default async function BiPage() {
  await requireAuth()
  return (
    <PageShell title="داشبورد تحلیلی (BI)" description="شاخص‌های کلیدی عملکرد دفتر برای وکیل سرپرست" comingSoon expectedSprint="۳">
      <ComingSoon
        variant="overlay"
        title="داشبورد تحلیلی مدیریتی"
        expectedSprint="۳"
        icon="chart-simple"
        description="نمای مدیریتی از عملکرد دفتر: نرخ موفقیت، بهره‌وری کارآموزان، سودآوری هر نوع پرونده و پیش‌بینی درآمد."
        bullets={[
          'نرخ موفقیت به تفکیک نوع دعوا و شعبه',
          'بهره‌وری هر کارآموز بر اساس اقدامات و پرونده',
          'سودآوری هر پرونده پس از کسر هزینه‌ها',
          'هشدار پرونده‌های بدون اقدام',
        ]}
      >
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {biKpis.map((k) => (
              <StatTile key={k.label} label={k.label} value={k.value} hint={k.delta} tone={k.tone} />
            ))}
          </div>
          <Card>
            <CardHeader><CardTitle>روند عملکرد فصلی</CardTitle></CardHeader>
            <CardContent className="h-[220px] rounded-lg bg-muted/40" />
          </Card>
        </div>
      </ComingSoon>
    </PageShell>
  )
}
