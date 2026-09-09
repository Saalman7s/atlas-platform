import { requireAuth } from '@/lib/current-user'
import { ComingSoon, Card, CardContent, Badge, KeenIcon, PageShell } from '@atlas/ui'
import { sampleDirectory } from '@/lib/sample-data'

export const metadata = { title: 'دایرکتوری عمومی وکلا' }

export default async function DirectoryPage() {
  await requireAuth()
  return (
    <PageShell title="دایرکتوری عمومی وکلا" description="جست‌وجوی عمومی وکلا بر اساس تخصص و شهر — موتور رشد سئوی محصول" comingSoon expectedSprint="۲">
      <ComingSoon
        variant="overlay"
        title="دایرکتوری و جست‌وجوی عمومی وکلا"
        expectedSprint="۲"
        icon="geolocation"
        description="فهرست عمومی و قابل ایندکس وکلای تأییدشده، با صفحات فرود تخصص و شهر — تا صفحه‌ی رزومه‌ی شما از مسیرهای بیشتری دیده شود."
        bullets={[
          'فیلتر بر اساس تخصص، شهر و سابقه',
          'صفحات فرود «وکیل ملکی در مشهد» و مشابه',
          'اتصال مستقیم به صفحه‌ی رزومه‌ی هر وکیل',
          'تعهد ما زیرساخت سئو و ایندکس است، نه رتبه‌ی گوگل',
        ]}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {sampleDirectory.map((v) => (
            <Card key={v.id}>
              <CardContent className="flex items-center gap-4 p-4">
                <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-base font-bold text-primary">{v.name.charAt(0)}</div>
                <div className="grow">
                  <p className="text-sm font-medium">{v.name}</p>
                  <p className="text-xs text-muted-foreground">{v.specialty} · {v.city}</p>
                </div>
                <div className="text-end">
                  <Badge variant="secondary" appearance="light" size="sm"><KeenIcon icon="star" className="text-[10px]" /> {v.rating}</Badge>
                  <p className="mt-1 text-[11px] text-muted-foreground">{String(v.years).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])} سال سابقه</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </ComingSoon>
    </PageShell>
  )
}
