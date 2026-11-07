// Source: apps/bazaar/app/(protected)/periods/page.tsx — گارد سمت سرور
// فاز ۱۷ گام ۵ (docs/bazaar/features/purchasing-costing-and-investors.md §۴-۳، §۵-۴، §۸-۴) —
// گزارش سود دوره — ماهانه و فصلی (کارت ۱۲).
// ق۱۳: فقط ADMIN/SUPER_ADMIN، گارد سمت سرور، redirect('/pos').
// 🔴 این صفحه هیچ‌چیزی نمی‌نویسد (BRIEF ت۷).
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { Container } from '@atlas/ui'
import { PeriodReportClient } from './components/period-report-client'

export const metadata = { title: 'گزارش سود دوره | بازار' }

export default async function PeriodReportPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <PeriodReportClient />
    </Container>
  )
}
