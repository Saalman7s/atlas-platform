import { requireAuth } from '@/lib/current-user'
import { PageShell } from '@atlas/ui'
import { VoiceNote } from './voice-note'

export const metadata = { title: 'یادداشت صوتی' }

export default async function VoicePage() {
  await requireAuth()
  return (
    <PageShell title="یادداشت صوتی" description="پس از جلسه صحبت کنید یا متن را بنویسید؛ دستیار آن را به خلاصه، تصمیم‌ها و اقدامات بعدی تبدیل می‌کند">
      <VoiceNote />
    </PageShell>
  )
}
