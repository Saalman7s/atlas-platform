import { requireAuth } from '@/lib/current-user'
import { ComingSoon, PageShell } from '@atlas/ui'

export const metadata = { title: 'دستیار صوتی' }

export default async function VoicePage() {
  await requireAuth()
  return (
    <PageShell title="دستیار صوتی" description="یادداشت صوتی و تبدیل گفتار به متن فارسی" comingSoon expectedSprint="۳">
      <ComingSoon
        title="دستیار صوتی و یادداشت گفتاری"
        expectedSprint="۳"
        icon="microphone-2"
        description="پس از جلسه‌ی دادگاه، صحبت کنید تا خلاصه‌ی جلسه به‌صورت متن در پرونده ثبت شود."
        bullets={[
          'ضبط یادداشت صوتی و پیوست آن به پرونده',
          'تبدیل گفتار فارسی به متن قابل ویرایش',
          'ثبت دستور صوتی برای ساخت اقدام و یادآوری',
          'محدوده‌ی سرویس و بودجه‌ی آن در انتظار تأیید کارفرما',
        ]}
      />
    </PageShell>
  )
}
