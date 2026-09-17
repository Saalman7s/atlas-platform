// فاز ۲۴ (docs/bazaar/features/accounting-suite.md بخش ۲-۲) — مراکز هزینه.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { PageShell, ComingSoon } from '@atlas/ui'
import { CostCentersTable } from './components/cost-centers-table'

export const metadata = { title: 'مراکز هزینه | بازار' }

export default async function CostCentersPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <PageShell title="مراکز هزینه" description="سرشکن هزینه بر مبنای مرکز هزینه، نه فقط سرفصل" comingSoon expectedSprint="۲۴">
      <ComingSoon
        variant="overlay"
        title="مراکز هزینه"
        expectedSprint="۲۴"
        icon="briefcase"
        description="هزینه‌های مشترک (اجاره، حقوق اداری) روی مرکز هزینه سرشکن می‌شود تا گزارش سودآوری هر شعبه/بخش جدا دیده شود."
        bullets={[
          'تعریف مرکز هزینه و اتصال آن به سند حسابداری',
          'گزارش هزینهٔ هر مرکز در دورهٔ مالی',
          'سرشکن خودکار هزینه‌های مشترک بین چند مرکز',
        ]}
      >
        <CostCentersTable />
      </ComingSoon>
    </PageShell>
  )
}
