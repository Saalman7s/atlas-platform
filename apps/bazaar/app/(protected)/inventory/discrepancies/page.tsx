// Source: apps/bazaar/app/(protected)/assets/page.tsx (گارد سمت سرور + Container)
// فاز ۱۹ کارت ۱۵ — دفتر مغایرت انبار (سند
// docs/bazaar/features/inventory-discrepancy.md §۲-۲ ردیف ۳، §۵ پ۱۰ ب).
//
// گیت: عیناً همان assets/page.tsx — پ۷ الف «ADMIN و بالاتر». این گیت تکرارِ گیت
// سمت API نیست، لایهٔ دوم است: هر سه مسیر /api/inventory/discrepancies* خودشان
// requireAdmin دارند، این‌جا فقط کاربر غیرمجاز صفحهٔ خالی نمی‌بیند بلکه به /pos
// برمی‌گردد.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { Container } from '@atlas/ui'
import { DiscrepanciesToolbar } from './components/discrepancies-toolbar'
import { DiscrepancyList } from './components/discrepancy-list'

export const metadata = { title: 'دفتر مغایرت انبار | بازار' }

export default async function InventoryDiscrepanciesPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <DiscrepanciesToolbar />
      <DiscrepancyList />
    </Container>
  )
}
