// فاز ۲۴ (docs/bazaار/features/accounting-suite.md بخش ۲-۲) — دورهٔ مالی و بستن حساب‌ها.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { PageShell, ComingSoon, SampleDataNotice, StatTile, Badge } from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'
import { sampleFiscalYear } from '@/lib/sample-data'

export const metadata = { title: 'دورهٔ مالی | بازار' }

export default async function FiscalYearPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <PageShell title="دورهٔ مالی و بستن حساب‌ها" description="دورهٔ مالی جلالی، بستن حساب‌های موقت و سند اختتامیه" comingSoon expectedSprint="۲۴">
      <ComingSoon
        variant="overlay"
        title="دورهٔ مالی"
        expectedSprint="۲۴"
        icon="calendar-tick"
        description="بستن دورهٔ مالی یعنی سند اختتامیهٔ خودکار برای حساب‌های موقت و سند افتتاحیهٔ خودکار برای دورهٔ بعد."
        bullets={[
          'دورهٔ مالی بر مبنای سال جلالی',
          'بستن حساب‌های موقت (درآمد/هزینه) با یک کلیک',
          'سند اختتامیه و افتتاحیهٔ خودکار دورهٔ بعد',
          'سند افتتاحیه از مانده‌های اول دوره برای مشتری‌ای که از نرم‌افزار قبلی می‌آید',
        ]}
      >
        <div className="space-y-3">
          <SampleDataNotice expectedSprint="۲۴" />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatTile label="دورهٔ جاری" value={sampleFiscalYear.title} />
            <StatTile label="شروع دوره" value={toJalali(sampleFiscalYear.start)} />
            <StatTile label="پایان دوره" value={toJalali(sampleFiscalYear.end)} />
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="success" appearance="light" size="sm">باز</Badge>
            <span className="text-sm text-muted-foreground">سند اختتامیه هنوز صادر نشده است</span>
          </div>
        </div>
      </ComingSoon>
    </PageShell>
  )
}
