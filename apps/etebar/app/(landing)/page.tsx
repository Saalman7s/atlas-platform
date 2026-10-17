// صفحه‌ی فرود عمومی اعتبار (`/`) — docs/etebar/features/landing.md.
// پیش از این `/` همه را به /login می‌فرستاد؛ رفتار «کاربر واردشده → داشبورد» این‌جا حفظ شده و فقط
// بازدیدکننده‌ی خارج‌شده لندینگ را می‌بیند. سشن سمت سرور چک می‌شود (بی رفت‌وبرگشت کلاینت).
// این فایل فقط بخش‌ها را می‌چیند؛ همه‌ی متن‌ها در config/landing.ts است.
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { getLandingContent } from '@/config/landing'
import { LandingHeader } from './components/header'
import { HeroSection } from './components/hero'
import { SharesSection } from './components/shares'
import { StepsSection } from './components/steps'
import { AboutSection } from './components/about'
import { AchievementsSection } from './components/achievements'
import { RoadmapSection } from './components/roadmap'
import { PrinciplesSection } from './components/principles'
import { FaqSection } from './components/faq'
import { CtaSection } from './components/cta'
import { LandingFooter } from './components/footer'

export async function generateMetadata(): Promise<Metadata> {
  const { seo, coop } = getLandingContent()
  return {
    metadataBase: new URL(seo.siteUrl),
    // absolute: قالب «%s | اعتبار» layout ریشه برای لندینگ تعاونی نامناسب است — نام تعاونی اول می‌آید
    title: { absolute: seo.title },
    description: seo.description,
    alternates: { canonical: '/' },
    openGraph: {
      title: seo.title,
      description: seo.description,
      url: '/',
      siteName: coop.name,
      locale: 'fa_IR',
      type: 'website',
      images: [{ url: coop.logo, alt: coop.logoAlt }],
    },
    twitter: { card: 'summary', title: seo.title, description: seo.description, images: [coop.logo] },
    robots: { index: true, follow: true },
    icons: { icon: coop.logo },
  }
}

export default async function LandingPage() {
  const session = await getServerSession(authOptions)
  if (session?.user) {
    redirect('/dashboard')
  }

  const content = getLandingContent()

  return (
    <>
      <LandingHeader coop={content.coop} product={content.product} nav={content.nav} soonLabel={content.soonLabel} />
      <main className="w-full overflow-x-clip">
        <HeroSection hero={content.hero} draftLabel={content.draftLabel} soonLabel={content.soonLabel} />
        {/* ترتیب = مسیر بازدیدکننده‌ای که از اطلاعیه‌ی خرید سهام آمده: شرایط → چطور → چه کسی هستیم → برنامه.
            بخش‌های ویژه‌ی تعاونی گاز برای استقرار دیگر null‌اند و نمی‌آیند (config/landing.ts). */}
        {content.shares && <SharesSection shares={content.shares} soonLabel={content.soonLabel} />}
        <StepsSection steps={content.steps} panel={content.panel} soonLabel={content.soonLabel} />
        <AboutSection about={content.about} draftLabel={content.draftLabel} />
        {content.achievements && <AchievementsSection achievements={content.achievements} soonLabel={content.soonLabel} />}
        {content.roadmap && <RoadmapSection roadmap={content.roadmap} />}
        {content.principles && <PrinciplesSection principles={content.principles} />}
        <FaqSection faq={content.faq} draftLabel={content.draftLabel} />
        <CtaSection cta={content.cta} draftLabel={content.draftLabel} soonLabel={content.soonLabel} />
      </main>
      <LandingFooter content={content} />
    </>
  )
}
