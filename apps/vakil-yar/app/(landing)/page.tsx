// صفحه‌ی فرود عمومی — امروز `/` فقط یک `redirect` سه‌خطی بود (هیچ‌کس بدون حساب چیزی از
// محصول نمی‌دید). این فایل آن ریدایرکت را برای کاربر واردشده حفظ می‌کند، ولی برای بازدیدکننده‌ی
// خارج‌شده صفحه‌ی فرود کامل را می‌سازد. رجوع به
// docs/vakil-yar/features/landing-and-mobile-nav.md بند ۴ — الگوی shaback یک
// `auth-redirect.tsx` سمت کلاینت دارد؛ این‌جا چون Server Component داریم، سشن مستقیم
// این‌جا چک می‌شود، بدون رفت‌وبرگشت کلاینت اضافه.
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { branding } from '@/config/branding'
import { getSiteUrl } from '@/lib/resume/site'
import { LandingHeader } from './components/header'
import { HeroSection } from './components/hero'
import { AudienceSection } from './components/audience'
import { FeaturesSection } from './components/features'
import { ResumeShowcaseSection } from './components/resume-showcase'
import { PlansSection } from './components/roles'
import { FaqSection } from './components/faq'
import { CtaSection } from './components/cta'
import { LandingFooter } from './components/footer'

export async function generateMetadata(): Promise<Metadata> {
  // پسوند نام برند را layout.tsx ریشه (title.template: `%s | ${branding.name}`) اضافه
  // می‌کند — این‌جا تکرار نشود (همان قاعده‌ی مستندشده در app/vakil/[slug]/page.tsx).
  const title = branding.tagline
  const description = branding.description
  const url = getSiteUrl()

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: branding.name,
      type: 'website',
    },
    // صفحه‌ی فرود تنها صفحه‌ی عمومیِ عمداً ایندکس‌شونده در ریشه‌ی سایت است —
    // robots.ts فقط /dashboard و /api را disallow می‌کند، پس این‌جا نیازی به override نیست.
    robots: { index: true, follow: true },
  }
}

export default async function LandingPage() {
  const session = await getServerSession(authOptions)
  if (session?.user) {
    redirect('/dashboard')
  }

  return (
    <main className="w-full overflow-x-hidden">
      <LandingHeader />
      <HeroSection />
      <AudienceSection />
      <FeaturesSection />
      <ResumeShowcaseSection />
      <PlansSection />
      <FaqSection />
      <CtaSection />
      <LandingFooter />
    </main>
  )
}
