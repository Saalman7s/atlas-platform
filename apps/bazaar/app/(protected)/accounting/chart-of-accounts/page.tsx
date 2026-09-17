// فاز ۲۴ (docs/bazaar/features/accounting-suite.md بخش ۲-۱) — سرفصل حساب‌ها (کدینگ چهارسطحی).
// گیت سمت سرور مثل apps/bazaar/app/(protected)/purchases/page.tsx — دادهٔ مالی، اپراتور صندوق نبیند.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { PageShell, ComingSoon } from '@atlas/ui'
import { ChartOfAccountsTable } from './components/chart-of-accounts-table'

export const metadata = { title: 'سرفصل حساب‌ها | بازار' }

export default async function ChartOfAccountsPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <PageShell
      title="سرفصل حساب‌ها"
      description="کدینگ چهارسطحی حساب‌ها — گروه، کل، معین و تفصیلی"
      comingSoon
      expectedSprint="۲۴"
    >
      <ComingSoon
        variant="overlay"
        title="سرفصل حساب‌ها (کدینگ چهارسطحی)"
        expectedSprint="۲۴"
        icon="tree"
        description="درخت حساب پیش‌فرض قابل‌ویرایش با سه نسخهٔ فروشگاهی، بازرگانی و تولیدی — حسابدار از صفر سرفصل نمی‌سازد."
        bullets={[
          'کدینگ استاندارد ایران: گروه / کل / معین / تفصیلی',
          'تفصیلی شناور برای مشتری، تأمین‌کننده، پرسنل و پروژه',
          'سه نسخهٔ پیش‌فرض: فروشگاهی، بازرگانی، تولیدی',
          'افزودن، ویرایش و غیرفعال‌سازی سرفصل با کنترل تکراری نبودن کد',
        ]}
      >
        <ChartOfAccountsTable />
      </ComingSoon>
    </PageShell>
  )
}
