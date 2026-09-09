import { requireAuth } from '@/lib/current-user'
import { ComingSoon, Card, CardContent, CardHeader, CardTitle, Badge, PageShell } from '@atlas/ui'

export const metadata = { title: 'جلسات تصویری' }

const MEETINGS = [
  { id: 'v1', title: 'مشاوره‌ی تصویری — آقای مهدی زمانی', date: '۱۴۰۵/۰۶/۲۴ — ۱۱:۰۰', status: 'زمان‌بندی‌شده' },
  { id: 'v2', title: 'جلسه‌ی هماهنگی با کارآموزان', date: '۱۴۰۵/۰۶/۲۵ — ۰۹:۰۰', status: 'زمان‌بندی‌شده' },
  { id: 'v3', title: 'مشاوره‌ی تصویری — مؤسسه‌ی عمران توس', date: '۱۴۰۵/۰۶/۱۸ — ۱۶:۰۰', status: 'برگزارشده' },
]

export default async function VideoMeetingsPage() {
  await requireAuth()
  return (
    <PageShell
      title="جلسات تصویری"
      description="مشاوره‌ی تصویری با موکل و جلسات داخلی دفتر، با ارسال لینک اختصاصی"
      comingSoon
      expectedSprint="۲"
    >
      <ComingSoon
        variant="overlay"
        title="مشاوره و جلسات تصویری"
        expectedSprint="۲"
        icon="monitor-mobile"
        description="اتصال به سرویس جلسات تصویری (اسکای‌روم) با ساخت خودکار لینک و ارسال آن به موکل — طبق تصمیم کارفرما، فعال‌سازی در فاز ۲."
        bullets={[
          'ساخت لینک جلسه و ارسال پیامکی به موکل',
          'اتصال جلسه به پرونده و ثبت خودکار در تقویم',
          'اتاق جلسه‌ی داخلی برای سرپرست و کارآموزان',
          'آرشیو جلسات برگزارشده',
        ]}
      >
        <Card>
          <CardHeader><CardTitle>جلسات</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {MEETINGS.map((m) => (
              <div key={m.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                <div>
                  <p className="text-sm font-medium">{m.title}</p>
                  <p className="text-xs text-muted-foreground">{m.date}</p>
                </div>
                <Badge variant={m.status === 'برگزارشده' ? 'secondary' : 'primary'} appearance="light" size="sm">{m.status}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </ComingSoon>
    </PageShell>
  )
}
