import { requireAuth } from '@/lib/current-user'
import { ComingSoon, Card, CardContent, Badge, Input, KeenIcon, PageShell } from '@atlas/ui'
import { sampleLaws } from '@/lib/sample-data'

export const metadata = { title: 'بانک قوانین' }

export default async function LawsPage() {
  await requireAuth()
  return (
    <PageShell title="بانک قوانین" description="جست‌وجوی متن قوانین، مواد و آرای وحدت رویه" comingSoon expectedSprint="۲">
      <ComingSoon
        variant="overlay"
        title="بانک قوانین"
        expectedSprint="۲"
        icon="book"
        description="جست‌وجوی سریع در متن قوانین و مواد. منبع داده‌ی حقوقی باید از سوی کارفرما تأمین شود — تولید محتوای حقوقی خارج از دامنه‌ی قرارداد است."
        bullets={[
          'جست‌وجوی تمام‌متن در قوانین و مواد',
          'ذخیره‌ی ماده‌ی موردعلاقه و افزودن آن به لایحه',
          'دسته‌بندی بر اساس قانون مادر و موضوع',
        ]}
      >
        <div className="space-y-3">
          <div className="relative">
            <KeenIcon icon="magnifier" className="absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="جست‌وجو در قوانین… مثلاً «چک»" className="ps-9" />
          </div>
          {sampleLaws.map((l) => (
            <Card key={l.id}>
              <CardContent className="space-y-2 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium">{l.title}</p>
                  <Badge variant="secondary" appearance="light" size="sm">{l.tag}</Badge>
                </div>
                <p className="text-xs leading-6 text-muted-foreground">{l.body}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </ComingSoon>
    </PageShell>
  )
}
