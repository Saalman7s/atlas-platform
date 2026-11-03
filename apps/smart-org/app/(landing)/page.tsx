// صفحه‌ی فرود عمومی سازمان هوشمند (`/`) — docs/smart-org/PLAN.md، کارت ۰۷ ی دمو.
// پیش از این `/` همه را به /login می‌فرستاد (کارت ۵).
// رفتار کاربر واردشده: redirect به /dashboard (سشن سرور، بدون رفت‌وبرگشت کلاینت).
// بازدیدکننده‌ی خارج‌شده: لندینگ عمومی را می‌بیند.
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { getLandingContent } from '@/config/landing'
import { LandingHeader } from './components/header'
import { HeroSection } from './components/hero'
import { FeaturesSection } from './components/features'
import { DeploySection } from './components/deploy'
import { CtaSection } from './components/cta'
import { LandingFooter } from './components/footer'

export async function generateMetadata(): Promise<Metadata> {
  const { meta } = getLandingContent()
  return {
    title: { absolute: meta.title },
    description: meta.description,
    ...(meta.siteUrl && { metadataBase: new URL(meta.siteUrl) }),
    alternates: { canonical: '/' },
    openGraph: {
      title: meta.title,
      description: meta.description,
      url: '/',
      locale: 'fa_IR',
      type: 'website',
    },
    robots: { index: true, follow: true },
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
      <LandingHeader nav={content.nav} />
      <main className="w-full overflow-x-clip">
        <HeroSection hero={content.hero} />
        <FeaturesSection features={content.features} />
        <DeploySection deploy={content.deploy} />
        <CtaSection cta={content.cta} />
      </main>
      <LandingFooter footer={content.footer} />
    </>
  )
}
