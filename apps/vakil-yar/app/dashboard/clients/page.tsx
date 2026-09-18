import { PageShell } from '@atlas/ui'
import { requireAuth, requireTenant } from '@/lib/current-user'
import { listClientsForTenant } from '@/lib/case/client-service'
import { ClientsPanel } from './components/clients-panel'

export const metadata = { title: 'موکلین' }

export default async function ClientsPage() {
  await requireAuth()
  const { tenantId } = await requireTenant()
  const clients = await listClientsForTenant(tenantId)

  return (
    <PageShell title="موکلین" description="اطلاعات هویتی و تماس موکلین، پرونده‌ها و حساب هر موکل">
      <ClientsPanel initialClients={clients} />
    </PageShell>
  )
}
