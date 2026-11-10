// یک جای واحد برای «صفحه را نساختیم چون …» ی همه‌ی صفحه‌های پروژه.
//
// دو حالت فرق دارند و نباید قاطی شوند:
// - ERP پایین است ⇒ `ErpUnavailable` با دکمه‌ی «تلاش دوباره» (ریسک ۶ه)
// - نقش/لینک ⇒ پیام صریح فارسی، بی دکمه؛ تلاش دوباره چیزی را عوض نمی‌کند.
//
// Server component (از `pmErrorMessage` ی server-only می‌خواند).
import { Card, CardContent, KeenIcon, PageShell } from '@atlas/ui'
import { isErpUnavailable } from '@atlas/erpnext'
import { ErpUnavailable } from '@/components/pm/erp-unavailable'
import { pmErrorMessage } from '@/lib/pm/guard'

export function PmErrorCard({ error }: { error: unknown }) {
  if (isErpUnavailable(error)) return <ErpUnavailable />

  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
        <KeenIcon icon="information-2" className="text-3xl text-muted-foreground" />
        <p className="max-w-md text-sm font-medium text-foreground">{pmErrorMessage(error)}</p>
      </CardContent>
    </Card>
  )
}

/** همان کارت، داخل قالب استاندارد صفحه (قاعده‌ی ۰: هر صفحه `PageShell`). */
export function PmErrorShell({
  error,
  title,
  description,
}: {
  error: unknown
  title: string
  description?: string
}) {
  return (
    <PageShell title={title} description={description}>
      <PmErrorCard error={error} />
    </PageShell>
  )
}
