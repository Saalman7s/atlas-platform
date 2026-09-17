// فاز ۲۴ (docs/bazaar/features/accounting-suite.md بخش ۵) — داشبورد مالی، صفحهٔ واقعی
// این فاز (بدون comingSoon). گیت مثل app/(protected)/reports/page.tsx: فقط ADMIN/SUPER_ADMIN
// — تلهٔ ۶-۸ سند فاز ۱۷: صندوق‌دار نباید داشبورد مالی ببیند.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { Container, Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { DashboardContent } from './components/dashboard-content'

export const metadata = { title: 'داشبورد مالی | بازار' }

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>داشبورد مالی</ToolbarTitle>
            <p className="text-sm text-muted-foreground">وضعیت فروش، بدهکاران، چک‌ها و نسبت‌های مالی در یک نگاه</p>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container>
        <DashboardContent />
      </Container>
    </>
  )
}
