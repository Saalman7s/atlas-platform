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
import { MissionVisionSection } from './components/mission-vision-section';
import { TeamSection } from './components/team-section';

export default function AboutUsPage() {
  const { t } = useTranslation();
  return (
    <main className="w-full">
      <LandingHeader />
      <SharedHero
        icon="🏢"
        title={t('landing.aboutUs.page.hero.title')}
        subtitle={t('landing.aboutUs.page.hero.subtitle')}
        description={t('landing.aboutUs.page.hero.description')}
        ctaText=""
      />

      <FeatureSection
        number={t('landing.aboutUs.page.story.number')}
        title={t('landing.aboutUs.page.story.title')}
        content={t('landing.aboutUs.page.story.content')}
        image="/landing/User-research-bro.svg"
        imagePosition="left"
      />

      <MissionVisionSection />

      <BenefitsGrid
        columns={3}
        title={t('landing.aboutUs.page.values.title')}
        benefits={[
          { icon: '🎯', title: t('landing.aboutUs.page.values.quality.title'), description: t('landing.aboutUs.page.values.quality.description') },
          { icon: '💡', title: t('landing.aboutUs.page.values.innovation.title'), description: t('landing.aboutUs.page.values.innovation.description') },
          { icon: '🤝', title: t('landing.aboutUs.page.values.trust.title'), description: t('landing.aboutUs.page.values.trust.description') },
          { icon: '🚀', title: t('landing.aboutUs.page.values.growth.title'), description: t('landing.aboutUs.page.values.growth.description') },
          { icon: '🇮🇷', title: t('landing.aboutUs.page.values.local.title'), description: t('landing.aboutUs.page.values.local.description') },
          { icon: '⚡', title: t('landing.aboutUs.page.values.speed.title'), description: t('landing.aboutUs.page.values.speed.description') },
        ]}
      />

      <TeamSection />

      <FinalCTA
        title={t('landing.aboutUs.page.cta.title')}
        primaryText={t('landing.aboutUs.page.cta.primaryText')}
        primaryLink="/signup"
        secondaryText={t('landing.aboutUs.page.cta.secondaryText')}
        secondaryLink="/contact-us"
      />

      <LandingFooter waveColor="white" />
      <EitaaCTA />
    </main>
  );
}
