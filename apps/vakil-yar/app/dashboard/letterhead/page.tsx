import { PageShell } from '@atlas/ui'
import { requireAuth } from '@/lib/current-user'
import { LetterheadPanel } from './components/letterhead-panel'

export const metadata = { title: 'سربرگ و مهر' }

export default async function LetterheadPage() {
  await requireAuth()
  return (
    <PageShell
      title="سربرگ و مهر"
      description="سربرگ پیش‌فرض سامانه یا سربرگ اختصاصی شما، به‌همراه مهر وکالت — با خروجی چاپی"
    >
      <LetterheadPanel />
    </PageShell>
  )
}
