import { requireAuth } from '@/lib/current-user'
import { ComingSoon, Card, CardContent, Badge, Button, KeenIcon, PageShell } from '@atlas/ui'
import { sampleTemplates } from '@/lib/sample-data'

export const metadata = { title: 'فروشگاه قالب لایحه' }

export default async function TemplatesMarketPage() {
  await requireAuth()
  return (
    <PageShell title="فروشگاه قالب لایحه" description="خرید و دانلود آنی قالب‌های آماده‌ی لایحه و دادخواست" comingSoon expectedSprint="۴">
      <ComingSoon
        variant="overlay"
        title="مارکت‌پلیس قالب لایحه"
        expectedSprint="۴"
        icon="file-added"
        description="فروشگاه دیجیتال قالب‌های حقوقی با خرید و دانلود آنی، مستقیماً قابل بارگذاری در ویرایشگر سربرگ شما."
        bullets={[
          'خرید و دانلود آنی، بدون انتظار',
          'بارگذاری مستقیم قالب در ویرایشگر سربرگ',
          'امکان فروش قالب توسط خود وکلا',
        ]}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {sampleTemplates.map((t) => (
            <Card key={t.id}>
              <CardContent className="flex items-center gap-4 p-4">
                <KeenIcon icon="file" className="text-2xl text-muted-foreground" />
                <div className="grow">
                  <p className="text-sm font-medium">{t.title}</p>
                  <p className="text-xs text-muted-foreground">{String(t.downloads).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])} دانلود</p>
                </div>
                <div className="text-end">
                  <Badge variant="secondary" appearance="light" size="sm">{t.price} ریال</Badge>
                  <Button variant="outline" size="sm" className="mt-1.5 block w-full">خرید</Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </ComingSoon>
    </PageShell>
  )
}
