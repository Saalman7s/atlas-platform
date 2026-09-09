import { requireAuth } from '@/lib/current-user'
import { ComingSoon, PageShell } from '@atlas/ui'

export const metadata = { title: 'بارکدخوان پرونده' }

export default async function BarcodePage() {
  await requireAuth()
  return (
    <PageShell title="بارکدخوان پرونده" description="اسکن بارکد ابلاغیه و اوراق قضایی برای یافتن فوری پرونده" comingSoon expectedSprint="۳">
      <ComingSoon
        title="بارکدخوان پرونده"
        expectedSprint="۳"
        icon="scan-barcode"
        description="با دوربین موبایل بارکد روی ابلاغیه یا زونکن بایگانی را اسکن کنید و مستقیم وارد پرونده شوید."
        bullets={[
          'اسکن با دوربین موبایل در نسخه‌ی اندروید و PWA',
          'تولید بارکد اختصاصی برای زونکن هر پرونده',
          'یافتن پرونده در کمتر از یک ثانیه، بدون تایپ شماره',
        ]}
      />
    </PageShell>
  )
}
