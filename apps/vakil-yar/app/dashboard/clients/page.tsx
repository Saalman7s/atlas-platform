import { PageShell } from '@atlas/ui'
import { requireAuth } from '@/lib/current-user'
import { ClientsPanel } from './components/clients-panel'

export const metadata = { title: 'موکلین' }

export default async function ClientsPage() {
  await requireAuth()
  return (
    <PageShell title="موکلین" description="اطلاعات هویتی و تماس موکلین، پرونده‌ها و حساب هر موکل">
      <ClientsPanel />
    </PageShell>
  )
}
