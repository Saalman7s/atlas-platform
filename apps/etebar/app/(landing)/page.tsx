// صفحه‌ی فرود عمومی اعتبار (`/`) — docs/etebar/features/landing.md.
// `/` برای همه یکسان و لندینگ است؛ دیگر کسی را به /dashboard ریدایرکت نمی‌کند. دو جایگاه نشست‌دار
// (دکمه‌های هدر و هیرو) جزیره‌ی کلاینتی‌اند و بعد از hydration خودشان را پر می‌کنند — PACK.md §۲ بند ۷.
// این فایل فقط بخش‌ها را می‌چیند؛ همه‌ی متن‌ها در config/landing.ts است.
import type { Metadata } from 'next'
import { getLandingContent } from '@/config/landing'
import { LandingHeader } from './components/header'
import { HeroSection } from './components/hero'
import { ElectionCandidatesSection } from './components/election-candidates'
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

// ISR و نه static خالص: `config/landing.ts` چهار env (`ETEBAR_LANDING_{NAME,SHORT_NAME,LOGO,SITE_URL}`
// + `NEXTAUTH_URL`) را در زمان build می‌خواند، و `docker/prod/Dockerfile` هیچ‌کدام را build-arg نمی‌دهد —
// static خالص `siteUrl = http://localhost:3002` را برای همیشه در HTML می‌پخت. با ISR، بازتولید اول در
// کانتینر مقدار زمان اجرا را می‌گیرد و از آن پس تا ۳۰۰ ثانیه کش می‌شود (کارت ۰۶ قدم استقرار را می‌نویسد).
export const revalidate = 300

export default async function LandingPage() {
  const content = getLandingContent()

  return (
    <>
      <LandingHeader coop={content.coop} product={content.product} nav={content.nav} soonLabel={content.soonLabel} />
      <main className="w-full overflow-x-clip">
        <HeroSection hero={content.hero} draftLabel={content.draftLabel} soonLabel={content.soonLabel} />
        {/* ETB-M21: بخش موقت نامزدهای انتخابات — پس از ۱۴۰۵/۰۸/۱۹ حذف شود */}
        <ElectionCandidatesSection />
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
