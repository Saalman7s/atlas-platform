import { requireAuth } from '@/lib/current-user'
import { ComingSoon, Card, CardContent, CardHeader, CardTitle, Badge, Button, KeenIcon, PageShell } from '@atlas/ui'
import { samplePlans } from '@/lib/sample-data'

export const metadata = { title: 'اشتراک و پرداخت' }

export default async function SubscriptionPage() {
  const user = await requireAuth()
  return (
    <PageShell
      title="اشتراک و پرداخت"
      description="طرح فعلی شما و ارتقاء به طرح‌های بالاتر — پرداخت آنلاین از طریق درگاه"
      comingSoon
      expectedSprint="۲"
    >
      <Card className="border-primary/25 bg-primary/[0.03]">
        <CardHeader><CardTitle>طرح فعلی شما</CardTitle></CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm">طرح <b>{user.planKey ?? 'پایه'}</b> — فعال</p>
            <p className="mt-1 text-xs text-muted-foreground">اشتراک به کاربر تعلق می‌گیرد، نه به مؤسسه</p>
          </div>
          <Badge variant="success" appearance="light">فعال</Badge>
        </CardContent>
      </Card>

      <ComingSoon
        variant="overlay"
        title="خرید و ارتقاء اشتراک"
        expectedSprint="۲"
        icon="credit-cart"
        description="اتصال درگاه پرداخت و صفحه‌ی تعرفه. جدول قیمت (سه نقش × سه طرح) هنوز از کارفرما دریافت نشده است؛ بدون آن این بخش قابل تکمیل نیست."
        bullets={[
          'پرداخت آنلاین از طریق درگاه زیبال',
          'تمدید خودکار و یادآوری پیامکی پیش از انقضا',
          'صورت‌حساب و تاریخچه‌ی پرداخت‌ها',
          'قیمت هر طرح به ازای هر نقش، مستقل تعریف می‌شود',
        ]}
      >
        <div className="grid gap-4 lg:grid-cols-3">
          {samplePlans.map((p) => (
            <Card key={p.key}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  {p.title}
                  <Badge variant="secondary" appearance="light" size="sm">{p.price}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {p.features.map((f) => (
                  <p key={f} className="flex items-start gap-2 text-xs text-muted-foreground">
                    <KeenIcon icon="check-circle" className="mt-0.5 text-sm text-primary/70" />{f}
                  </p>
                ))}
                <Button variant="outline" size="sm" className="mt-3 w-full">انتخاب طرح</Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </ComingSoon>
    </PageShell>
  )
}
