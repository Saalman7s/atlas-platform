// فاز ۲۴ (docs/bazaar/features/accounting-suite.md بخش ۲-۲) — تراز آزمایشی.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { PageShell, ComingSoon } from '@atlas/ui'
import { TrialBalanceTabs } from './components/trial-balance-tabs'

export const metadata = { title: 'تراز آزمایشی | بازار' }

export default async function TrialBalancePage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <PageShell
      title="تراز آزمایشی"
      description="تراز ۴ و ۶ ستونی در سطح کل، معین و تفصیلی"
      comingSoon
      expectedSprint="۲۴"
    >
      <ComingSoon
        variant="overlay"
        title="تراز آزمایشی"
        expectedSprint="۲۴"
        icon="chart-simple"
        description="عبارتی که حسابدار ایرانی اول جست‌وجو می‌کند. بدون این گزارش، محصول برایش «سیستم فروش» است نه نرم‌افزار حسابداری."
        bullets={[
          'تراز ۲/۴/۶/۸ ستونی، قابل‌انتخاب در هر سطح کدینگ',
          'کنترل خودکار توازن جمع بدهکار و بستانکار',
          'خروجی اکسل و چاپ مطابق فرم استاندارد',
        ]}
      >
        <TrialBalanceTabs />
      </ComingSoon>
    </PageShell>
  )
}
