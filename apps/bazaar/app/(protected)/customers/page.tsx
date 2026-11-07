// پوستهٔ نمایشی CRM — کارت ۰۱ (docs/bazaar/tasks/crm-demo/PACK.md).
//
// 🔴 این صفحه دادهٔ نمایشی نشان می‌دهد: هیچ خواندن/نوشتنی در دیتابیس ندارد و هیچ
// API ای صدا نمی‌زند. پروندهٔ مشتری واقعی (فاز ۸ روادمپ) منتظر تصمیم حریم خصوصی
// است؛ تا آن موقع نشان «داده‌ی نمایشی» در سرصفحه، صداقتِ این صفحه با بیننده است.
//
// Source (ساختار صفحهٔ لیستی): apps/bazaar/app/(protected)/suppliers/page.tsx
// (گیت نقش سمت سرور + PageShell + کامپوننت فهرست کلاینت)
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { PageShell } from '@atlas/ui'
import { CustomerList } from './components/customer-list'
import { CustomersKpi } from './components/customers-kpi'
import { DemoDataBadge } from './components/demo-data-badge'

export const metadata = { title: 'مشتریان | بازار' }

export default async function CustomersPage() {
  // مانده حساب و جمع خرید مشتری، داده‌ی مالی است — همان گیتی که ذی‌نفعان دارد.
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <PageShell
      title="مشتریان"
      description="پروندهٔ مشتری، تاریخچهٔ خرید و مانده حساب — پیش‌نیاز فروش نسیه و چک دریافتنی"
      actions={<DemoDataBadge />}
    >
      <CustomersKpi />
      <CustomerList />
    </PageShell>
  )
}
