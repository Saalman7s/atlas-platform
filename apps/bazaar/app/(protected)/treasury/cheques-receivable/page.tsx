// فاز ۲۴ (docs/bazaar/features/accounting-suite.md بخش ۲-۴) — چک دریافتنی.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { PageShell, ComingSoon } from '@atlas/ui'
import { ChequesReceivableTable } from './components/cheques-receivable-table'

export const metadata = { title: 'چک دریافتنی | بازار' }

export default async function ChequesReceivablePage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <PageShell title="چک دریافتنی" description="چرخهٔ نزد ما → در جریان وصول → وصول‌شده/برگشتی" comingSoon expectedSprint="۲۴">
      <ComingSoon
        variant="overlay"
        title="چک‌های دریافتنی"
        expectedSprint="۲۴"
        icon="receipt-square"
        description="پرتقاضاترین گزارش مدیر مالی ایرانی — چک‌های سررسید نزدیک، به تفکیک بانک و طرف حساب."
        bullets={[
          'چرخهٔ وضعیت: نزد ما → در جریان وصول → وصول‌شده / برگشتی → واگذاری به دیگری',
          'دفتر چک و گزارش چک‌های سررسید نزدیک',
          'سند خودکار در وصول یا برگشت چک',
        ]}
      >
        <ChequesReceivableTable />
      </ComingSoon>
    </PageShell>
  )
}
