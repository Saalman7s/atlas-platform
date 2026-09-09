import { requireAuth } from '@/lib/current-user'
import { ComingSoon, Card, CardContent, CardHeader, CardTitle, Badge, KeenIcon, PageShell } from '@atlas/ui'
import { sampleDocuments } from '@/lib/sample-data'

export const metadata = { title: 'آرشیو مدارک' }

export default async function DocumentsPage() {
  await requireAuth()
  return (
    <PageShell title="آرشیو مدارک" description="بارگذاری، دسته‌بندی و جست‌وجوی مدارک هر پرونده" comingSoon expectedSprint="۳">
      <ComingSoon
        variant="overlay"
        title="آرشیو مدارک پرونده"
        expectedSprint="۳"
        icon="folder"
        description="همه‌ی مدارک هر پرونده در یک جا: اسکن، دسته‌بندی، جست‌وجو و دسترسی سریع در جلسه‌ی دادگاه."
        bullets={[
          'بارگذاری تصویر و PDF با فشرده‌سازی خودکار',
          'اتصال هر مدرک به پرونده و موکل',
          'جست‌وجو در نام و برچسب مدارک',
          'کنترل دسترسی بر اساس نقش و قابلیت',
        ]}
      >
        <Card>
          <CardHeader><CardTitle>مدارک اخیر</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {sampleDocuments.map((d) => (
              <div key={d.id} className="flex items-center gap-3 rounded-lg border border-border p-3">
                <KeenIcon icon="file" className="text-base text-muted-foreground" />
                <div className="grow">
                  <p className="text-sm font-medium">{d.name}</p>
                  <p className="text-xs text-muted-foreground">پرونده {d.caseRef} · {d.size} · {d.date}</p>
                </div>
                <Badge variant="secondary" appearance="light" size="sm">{d.caseRef}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </ComingSoon>
    </PageShell>
  )
}
