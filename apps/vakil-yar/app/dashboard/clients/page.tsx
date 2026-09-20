import { PageShell } from '@atlas/ui'
import { can, requireTenant } from '@/lib/current-user'
import { listClientsForTenant } from '@/lib/case/client-service'
import { ClientsPanel } from './components/clients-panel'

export const metadata = { title: 'موکلین' }

export default async function ClientsPage() {
  const { user, tenantId } = await requireTenant()

  // گیت ماژول: client.manage به وکیل مستقل (صاحب موکلینش) و سرپرست (بند ۲-۳ پیوست
  // قرارداد: «مشاهده‌ی کل پرونده‌های دفتر»، بدون موکلش معنا ندارد) داده شده — نه
  // شرط دستی روی roleKey/planKey. الگو از app/dashboard/case-analytics/page.tsx.
  // بدون این گیت، STAFF با هر دسترسی سفارشی می‌توانست نام/موبایل/کد ملی همه‌ی
  // موکلین مؤسسه را ببیند (اشکال امنیتی رفع‌شده در همین نشست).
  if (!(await can(user, 'client.manage'))) throw new Error('FORBIDDEN')

  const clients = await listClientsForTenant(tenantId)

  return (
    <PageShell title="موکلین" description="اطلاعات هویتی و تماس موکلین، پرونده‌ها و حساب هر موکل">
      <ClientsPanel initialClients={clients} />
    </PageShell>
  )
}
