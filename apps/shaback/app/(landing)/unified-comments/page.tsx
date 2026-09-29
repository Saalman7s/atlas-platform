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
import { FeaturesListSection } from './components/features-list-section';

export default function UnifiedCommentsPage() {
  const { t } = useTranslation();

  return (
    <main className="w-full">
      <LandingHeader />
      <SharedHero
        icon="💬"
        title={t('landing.unifiedComments.page.heroTitle')}
        subtitle={t('landing.unifiedComments.page.heroSubtitle')}
        description={t('landing.unifiedComments.page.heroDescription')}
      />

      <FeatureSection
        number="01."
        title={t('landing.unifiedComments.page.feature1Title')}
        content={t('landing.unifiedComments.page.feature1Content')}
        image="/landing/Software-integration-pana.svg"
        imagePosition="left"
      />

      <FeatureSection
        number="02."
        title={t('landing.unifiedComments.page.feature2Title')}
        content={t('landing.unifiedComments.page.feature2Content')}
        image="/landing/Chat-bot-amico-1.svg"
        imagePosition="right"
      />

      <BenefitsGrid
        columns={3}
        title={t('landing.unifiedComments.page.benefitsTitle')}
        subtitle={t('landing.unifiedComments.page.benefitsSubtitle')}
        benefits={[
          { icon: '💬', title: t('landing.unifiedComments.page.benefits.unifiedInbox.title'), description: t('landing.unifiedComments.page.benefits.unifiedInbox.description') },
          { icon: '⚡', title: t('landing.unifiedComments.page.benefits.fastReply.title'), description: t('landing.unifiedComments.page.benefits.fastReply.description') },
          { icon: '🔔', title: t('landing.unifiedComments.page.benefits.instantNotifications.title'), description: t('landing.unifiedComments.page.benefits.instantNotifications.description') },
          { icon: '📊', title: t('landing.unifiedComments.page.benefits.engagementStats.title'), description: t('landing.unifiedComments.page.benefits.engagementStats.description') },
          { icon: '🎯', title: t('landing.unifiedComments.page.benefits.prioritization.title'), description: t('landing.unifiedComments.page.benefits.prioritization.description') },
          { icon: '✅', title: t('landing.unifiedComments.page.benefits.efficientManagement.title'), description: t('landing.unifiedComments.page.benefits.efficientManagement.description') },
        ]}
      />

      <FeaturesListSection />

      <FinalCTA
        title={t('landing.unifiedComments.page.ctaTitle')}
        subtitle={t('landing.unifiedComments.page.ctaSubtitle')}
      />

      <LandingFooter waveColor="white" />
      <EitaaCTA />
    </main>
  );
}
