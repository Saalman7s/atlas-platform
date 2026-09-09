import { requireAuth } from '@/lib/current-user'
import { ComingSoon, Card, CardContent, Badge, Button, PageShell } from '@atlas/ui'
import { sampleSupplies } from '@/lib/sample-data'

export const metadata = { title: 'لوازم دفتری وکلا' }

export default async function SuppliesMarketPage() {
  await requireAuth()
  return (
    <PageShell title="لوازم دفتری وکلا" description="کاتالوگ لوازم شخصی و دفتری و ثبت سفارش" comingSoon expectedSprint="۴">
      <ComingSoon
        variant="overlay"
        title="کاتالوگ لوازم دفتری"
        expectedSprint="۴"
        icon="basket"
        description="کاتالوگ و ثبت سفارش لوازم شخصی و دفتری وکلا. لجستیک و ارسال فیزیکی خارج از دامنه‌ی این قرارداد است."
        bullets={[
          'کاتالوگ محصولات با تصویر و قیمت',
          'ثبت سفارش و پیگیری وضعیت',
          'ارسال و لجستیک بر عهده‌ی تأمین‌کننده',
        ]}
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {sampleSupplies.map((s) => (
            <Card key={s.id}>
              <CardContent className="space-y-3 p-4">
                <div className="h-24 rounded-lg bg-muted/60" />
                <p className="text-sm font-medium">{s.title}</p>
                <Badge variant="secondary" appearance="light" size="sm">{s.price} ریال</Badge>
                <Button variant="outline" size="sm" className="w-full">افزودن به سبد</Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </ComingSoon>
    </PageShell>
  )
}
