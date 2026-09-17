// فاز ۲۴ (docs/bazaar/features/accounting-suite.md بخش ۲-۳) — ارزش افزوده.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { PageShell, ComingSoon } from '@atlas/ui'
import { VatTable } from './components/vat-table'

export const metadata = { title: 'ارزش افزوده | بازار' }

export default async function VatPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <PageShell title="ارزش افزوده" description="نرخ روی هر کالا/خدمت و اظهارنامهٔ فصلی" comingSoon expectedSprint="۲۴">
      <ComingSoon
        variant="overlay"
        title="مالیات بر ارزش افزوده"
        expectedSprint="۲۴"
        icon="percentage"
        description="نرخ ارزش افزوده روی هر کالا/خدمت (و معافیت‌ها)، با تفکیک مالیات و عوارض و اظهارنامهٔ فصلی آماده‌ی ارسال."
        bullets={[
          'نرخ ارزش افزوده به تفکیک کالا/خدمت و معافیت‌ها',
          'تفکیک مالیات از عوارض در هر فاکتور',
          'اظهارنامهٔ فصلی آماده برای ارسال',
        ]}
      >
        <VatTable />
      </ComingSoon>
    </PageShell>
  )
}
