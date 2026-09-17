// فاز ۲۴ (docs/bazaar/features/accounting-suite.md بخش ۲-۱ — تفصیلی شناور مشتری، فاز ۸ روادمپ).
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { PageShell, ComingSoon } from '@atlas/ui'
import { CustomersTable } from './components/customers-table'

export const metadata = { title: 'مشتریان | بازار' }

export default async function CustomersPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <PageShell title="مشتریان" description="حساب تفصیلی مشتری، پیش‌نیاز فروش نسیه و چک دریافتنی" comingSoon expectedSprint="۲۴">
      <ComingSoon
        variant="overlay"
        title="مشتریان (CRM)"
        expectedSprint="۲۴"
        icon="address-book"
        description="پرونده و مانده‌حساب هر مشتری — همان تفصیلی شناوری که فاکتور نسیه، چک دریافتنی و گزارش بدهکاران روی آن سوار می‌شود."
        bullets={[
          'پروندهٔ مشتری با تاریخچهٔ خرید و مانده حساب',
          'اتصال مستقیم به فاکتور نسیه و چک دریافتنی',
          'گزارش بزرگ‌ترین بدهکاران برای پیگیری وصول',
        ]}
      >
        <CustomersTable />
      </ComingSoon>
    </PageShell>
  )
}
