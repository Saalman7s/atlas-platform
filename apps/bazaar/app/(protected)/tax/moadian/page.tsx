// فاز ۲۴ (docs/bazaar/features/accounting-suite.md بخش ۲-۳ و تلهٔ شمارهٔ ۲) — سامانهٔ مؤدیان.
// مؤدیان یک فیلد اضافه نیست، یک چرخهٔ حالت با صف ارسال است — همین‌جا هم مدل صف دیده می‌شود.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { PageShell, ComingSoon } from '@atlas/ui'
import { MoadianTable } from './components/moadian-table'

export const metadata = { title: 'سامانهٔ مؤدیان | بازار' }

export default async function MoadianPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <PageShell title="سامانهٔ مؤدیان" description="صف ارسال صورتحساب الکترونیکی به کارپوشه" comingSoon expectedSprint="۲۴">
      <ComingSoon
        variant="overlay"
        title="سامانهٔ مؤدیان — صف ارسال صورتحساب الکترونیکی"
        expectedSprint="۲۴"
        icon="shield-tick"
        description="ارسال به کارپوشه از طریق API، امضای دیجیتال و شناسهٔ کالا/خدمت — با صف ارسال، وضعیت هر فاکتور و اصلاحیه/ابطال."
        bullets={[
          'شناسهٔ یکتای مالیاتی و شناسهٔ حافظهٔ مالیاتی روی هر فاکتور',
          'صف ارسال با وضعیت ارسال‌شده / تأییدشده / خطا',
          'صورتحساب اصلاحی، ابطالی و برگشت از فروش',
          'امضای دیجیتال و ارسال خودکار به کارپوشه',
        ]}
      >
        <MoadianTable />
      </ComingSoon>
    </PageShell>
  )
}
