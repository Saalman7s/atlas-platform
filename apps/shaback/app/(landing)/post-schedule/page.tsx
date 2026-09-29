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
import { PlatformSupportSection } from './components/platform-support-section';
import { HowItWorksSection } from './components/how-it-works-section';

export default function PostSchedulePage() {
  const { t } = useTranslation();

  return (
    <main className="w-full">
      <LandingHeader />
      <SharedHero
        icon="⏱️"
        title={t('landing.postSchedule.page.heroTitle')}
        subtitle={t('landing.postSchedule.page.heroSubtitle')}
        description={t('landing.postSchedule.page.heroDescription')}
      />

      <FeatureSection
        number="01."
        title={t('landing.postSchedule.page.featureTitle')}
        content={t('landing.postSchedule.page.featureContent')}
        image="/landing/Startup-life-cuate.svg"
        imagePosition="left"
      />

      <PlatformSupportSection />

      <BenefitsGrid
        columns={2}
        title={t('landing.postSchedule.page.benefitsTitle')}
        subtitle={t('landing.postSchedule.page.benefitsSubtitle')}
        benefits={[
          { icon: '📅', title: t('landing.postSchedule.page.benefit1Title'), description: t('landing.postSchedule.page.benefit1Description') },
          { icon: '🎯', title: t('landing.postSchedule.page.benefit2Title'), description: t('landing.postSchedule.page.benefit2Description') },
          { icon: '⚡', title: t('landing.postSchedule.page.benefit3Title'), description: t('landing.postSchedule.page.benefit3Description') },
          { icon: '📊', title: t('landing.postSchedule.page.benefit4Title'), description: t('landing.postSchedule.page.benefit4Description') },
        ]}
      />

      <HowItWorksSection />

      <FinalCTA
        title={t('landing.postSchedule.page.finalCtaTitle')}
        subtitle={t('landing.postSchedule.page.finalCtaSubtitle')}
      />

      <LandingFooter waveColor="white" />
      <EitaaCTA />
    </main>
  );
}
