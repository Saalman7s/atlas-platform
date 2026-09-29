'use client';
export const dynamic = 'force-dynamic';

import { useTranslation } from 'react-i18next';
import { LandingHeader } from '../components/header';
import { LandingFooter } from '../components/footer';
import { EitaaCTA } from '../components/eitaa-cta';
import { SharedHero } from '../components/shared-hero';
import { ContactForm } from './components/contact-form';
import { ContactInfoCards } from './components/contact-info-cards';
import { ResponseTimeNotice } from './components/response-time-notice';

export default function ContactUsPage() {
  const { t } = useTranslation('landing');

  return (
    <main className="w-full">
      <LandingHeader />
      <SharedHero
        icon="📧"
        title={t('contactUs.page.hero.title')}
        subtitle={t('contactUs.page.hero.subtitle')}
        description={t('contactUs.page.hero.description')}
        ctaText=""
      />

      <section className="py-16 md:py-24 bg-gray-50" dir="rtl">
        <div className="container mx-auto px-4 max-w-2xl">
          <ContactForm />
        </div>
      </section>

      <ContactInfoCards />
      <ResponseTimeNotice />

      <LandingFooter />
      <EitaaCTA />
    </main>
  );
}
