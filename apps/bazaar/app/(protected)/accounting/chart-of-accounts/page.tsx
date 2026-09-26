// فاز ۲۴ (docs/bazaar/features/accounting-suite.md بخش ۲-۱) — سرفصل حساب‌ها (کدینگ چهارسطحی).
// گیت سمت سرور مثل apps/bazaar/app/(protected)/purchases/page.tsx — دادهٔ مالی، اپراتور صندوق نبیند.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { Container } from '@atlas/ui'
import { ChartOfAccountsView } from './components/chart-of-accounts-view'

export const metadata = { title: 'سرفصل حساب‌ها | بازار' }

export default async function ChartOfAccountsPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <ChartOfAccountsView />
    </Container>
  )
}
