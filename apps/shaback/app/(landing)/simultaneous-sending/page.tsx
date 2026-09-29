'use client';
export const dynamic = 'force-dynamic';

import { useTranslation } from 'react-i18next';
import { LandingHeader } from '../components/header';
import { LandingFooter } from '../components/footer';
import { EitaaCTA } from '../components/eitaa-cta';
import { SharedHero } from '../components/shared-hero';
import { FeatureSection } from '../components/feature-section';
import { BenefitsGrid } from '../components/benefits-grid';
import { FinalCTA } from '../components/final-cta';
import { MultiPlatformSection } from './components/multi-platform-section';
import { SupportedPlatformsSection } from './components/supported-platforms-section';

export default function SimultaneousSendingPage() {
  const { t } = useTranslation();

  return (
    <main className="w-full">
      <LandingHeader />
      <SharedHero
        icon="📡"
        title={t('landing.simultaneousSending.page.heroTitle')}
        subtitle={t('landing.simultaneousSending.page.heroSubtitle')}
        description={t('landing.simultaneousSending.page.heroDescription')}
      />

      <MultiPlatformSection />

      <FeatureSection
        number="02."
        title={t('landing.simultaneousSending.page.feature2Title')}
        content={t('landing.simultaneousSending.page.feature2Content')}
        image="/landing/Time-management-bro-1.svg"
        imagePosition="right"
      />

      <BenefitsGrid
        columns={3}
        title={t('landing.simultaneousSending.page.benefitsTitle')}
        subtitle={t('landing.simultaneousSending.page.benefitsSubtitle')}
        benefits={[
          { icon: '⚡', title: t('landing.simultaneousSending.page.benefits.fastPublish.title'), description: t('landing.simultaneousSending.page.benefits.fastPublish.description') },
          { icon: '🎯', title: t('landing.simultaneousSending.page.benefits.wideReach.title'), description: t('landing.simultaneousSending.page.benefits.wideReach.description') },
          { icon: '📊', title: t('landing.simultaneousSending.page.benefits.centralManagement.title'), description: t('landing.simultaneousSending.page.benefits.centralManagement.description') },
          { icon: '✅', title: t('landing.simultaneousSending.page.benefits.messageConsistency.title'), description: t('landing.simultaneousSending.page.benefits.messageConsistency.description') },
          { icon: '🔄', title: t('landing.simultaneousSending.page.benefits.autoSync.title'), description: t('landing.simultaneousSending.page.benefits.autoSync.description') },
          { icon: '💡', title: t('landing.simultaneousSending.page.benefits.productivity.title'), description: t('landing.simultaneousSending.page.benefits.productivity.description') },
        ]}
      />

      <SupportedPlatformsSection />

      <FinalCTA
        title={t('landing.simultaneousSending.page.ctaTitle')}
        subtitle={t('landing.simultaneousSending.page.ctaSubtitle')}
      />

      <LandingFooter waveColor="white" />
      <EitaaCTA />
    </main>
  );
}
