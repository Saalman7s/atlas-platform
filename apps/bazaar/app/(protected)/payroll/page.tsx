// فاز ۲۴ (docs/bazaar/features/accounting-suite.md بخش ۲-۸) — حقوق و دستمزد.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { PageShell, ComingSoon } from '@atlas/ui'
import { PayrollTable } from './components/payroll-table'

export const metadata = { title: 'حقوق و دستمزد | بازار' }

export default async function PayrollPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <PageShell title="حقوق و دستمزد" description="احکام کارگزینی، بیمه، مالیات پلکانی و فیش حقوقی" comingSoon expectedSprint="۲۴">
      <ComingSoon
        variant="overlay"
        title="حقوق و دستمزد"
        expectedSprint="۲۴"
        icon="wallet"
        description="محاسبهٔ بیمهٔ تأمین اجتماعی، مالیات پلکانی، عیدی و سنوات — با خروجی فایل لیست بیمه و لیست مالیات، نه فقط گزارش روی صفحه."
        bullets={[
          'احکام کارگزینی و اتصال به حضور و غیاب',
          'محاسبهٔ بیمهٔ تأمین اجتماعی (سهم کارمند/کارفرما) و مالیات پلکانی',
          'عیدی، سنوات و فیش حقوقی قابل چاپ',
          'خروجی فایل لیست بیمه و لیست مالیات مطابق فرمت سازمان',
        ]}
      >
        <PayrollTable />
      </ComingSoon>
    </PageShell>
  )
}
