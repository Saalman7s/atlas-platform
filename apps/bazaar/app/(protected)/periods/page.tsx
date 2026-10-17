// Source: apps/bazaar/app/(protected)/stakeholders/page.tsx:15-18 — همان گارد سمت سرور.
// فاز ۱۷ گام ۵ (docs/bazaar/features/purchasing-costing-and-investors.md) — فهرست و
// ساخت دوره‌های مالی (فصل جلالی). ق۱۳: فقط ADMIN/SUPER_ADMIN، گیت سمت سرور، نه فقط منو.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { Container } from '@atlas/ui'
import { PeriodList } from './components/period-list'

export const metadata = { title: 'دوره‌های مالی | بازار' }

export default async function PeriodsPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <PeriodList />
    </Container>
  )
}
