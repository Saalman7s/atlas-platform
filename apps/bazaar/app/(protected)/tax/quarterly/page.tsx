// فاز ۲۴ (docs/bazaar/features/accounting-suite.md بخش ۲-۳) — معاملات فصلی (ماده ۱۶۹).
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { PageShell, ComingSoon } from '@atlas/ui'
import { QuarterlyTable } from './components/quarterly-table'

export const metadata = { title: 'معاملات فصلی | بازار' }

export default async function QuarterlyPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <PageShell title="معاملات فصلی" description="گزارش خرید و فروش با کد اقتصادی طرف — مادهٔ ۱۶۹" comingSoon expectedSprint="۲۴">
      <ComingSoon
        variant="overlay"
        title="گزارش معاملات فصلی"
        expectedSprint="۲۴"
        icon="calendar-search"
        description="خرید و فروش با کد اقتصادی/ملی طرف معامله، با خروجی فایل قابل بارگذاری در سامانهٔ معاملات فصلی."
        bullets={[
          'تجمیع خودکار خرید و فروش هر فصل از فاکتورهای ثبت‌شده',
          'کد اقتصادی/ملی طرف معامله',
          'خروجی فایل قابل بارگذاری در سامانهٔ سازمان امور مالیاتی',
        ]}
      >
        <QuarterlyTable />
      </ComingSoon>
    </PageShell>
  )
}
