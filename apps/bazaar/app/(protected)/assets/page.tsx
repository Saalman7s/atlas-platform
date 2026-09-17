// فاز ۲۴ (docs/bazaar/features/accounting-suite.md بخش ۲-۷) — دارایی ثابت و استهلاک.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { PageShell, ComingSoon } from '@atlas/ui'
import { AssetsTable } from './components/assets-table'

export const metadata = { title: 'دارایی ثابت | بازار' }

export default async function AssetsPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <PageShell title="دارایی ثابت و استهلاک" description="کارت دارایی، استهلاک خط مستقیم و نزولی، فروش و کنارگذاری" comingSoon expectedSprint="۲۴">
      <ComingSoon
        variant="overlay"
        title="دارایی ثابت"
        expectedSprint="۲۴"
        icon="archive-tick"
        description="کارت دارایی به‌همراه استهلاک خط مستقیم و نزولی طبق جدول سازمان امور مالیاتی، با سند استهلاک ماهانه/سالانهٔ خودکار."
        bullets={[
          'کارت دارایی و گروه‌بندی دارایی‌های ثابت',
          'استهلاک خط مستقیم و نزولی طبق جدول سازمان امور مالیاتی',
          'سند استهلاک ماهانه/سالانه، فروش و کنارگذاری دارایی',
        ]}
      >
        <AssetsTable />
      </ComingSoon>
    </PageShell>
  )
}
