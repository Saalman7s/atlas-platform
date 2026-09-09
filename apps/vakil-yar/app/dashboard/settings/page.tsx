import { requireAuth } from '@/lib/current-user'
import { PageShell } from '@atlas/ui'
import { SettingsPanel } from './components/settings-panel'

export const metadata = { title: 'تنظیمات' }

export default async function SettingsPage() {
  const user = await requireAuth()
  return (
    <PageShell title="تنظیمات" description="اطلاعات دفتر، اعلان‌ها و سرویس‌های متصل">
      <SettingsPanel userName={user.name ?? ''} />
    </PageShell>
  )
}
