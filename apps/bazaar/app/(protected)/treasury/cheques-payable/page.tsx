// فاز ۲۴ (docs/bazaar/features/accounting-suite.md بخش ۲-۴) — چک پرداختنی.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { PageShell, ComingSoon } from '@atlas/ui'
import { ChequesPayableTable } from './components/cheques-payable-table'

export const metadata = { title: 'چک پرداختنی | بازار' }

export default async function ChequesPayablePage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <PageShell title="چک پرداختنی" description="چرخهٔ صادرشده → پاس‌شده/برگشتی" comingSoon expectedSprint="۲۴">
      <ComingSoon
        variant="overlay"
        title="چک‌های پرداختنی"
        expectedSprint="۲۴"
        icon="notepad-bookmark"
        description="چک‌های صادرشده برای تأمین‌کننده و اجاره، با سررسید و وضعیت پاس/برگشت."
        bullets={[
          'چرخهٔ وضعیت: صادرشده → پاس‌شده / برگشتی',
          'دفتر چک پرداختنی به تفکیک بانک',
          'هشدار سررسید نزدیک برای پیشگیری از برگشت چک',
        ]}
      >
        <ChequesPayableTable />
      </ComingSoon>
    </PageShell>
  )
}
