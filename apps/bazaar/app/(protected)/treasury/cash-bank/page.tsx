// فاز ۲۴ (docs/bazaar/features/accounting-suite.md بخش ۲-۴) — صندوق و بانک.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { PageShell, ComingSoon } from '@atlas/ui'
import { CashBankTable } from './components/cash-bank-table'

export const metadata = { title: 'صندوق و بانک | بازار' }

export default async function CashBankPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <PageShell title="صندوق و بانک" description="حساب‌های نقدی و بانکی به‌همراه تنخواه‌گردان" comingSoon expectedSprint="۲۴">
      <ComingSoon
        variant="overlay"
        title="خزانه‌داری — صندوق و بانک"
        expectedSprint="۲۴"
        icon="bank"
        description="مدیریت چند صندوق و چند حساب بانکی با مانده‌ی لحظه‌ای، متصل به همان دفتر کل."
        bullets={[
          'چند صندوق و چند حساب بانکی هم‌زمان',
          'تنخواه‌گردان با سقف و تسویهٔ دوره‌ای',
          'انتقال وجه بین صندوق/بانک با سند خودکار',
        ]}
      >
        <CashBankTable />
      </ComingSoon>
    </PageShell>
  )
}
