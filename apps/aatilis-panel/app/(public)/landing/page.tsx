// Source: apps/onboarding-uzify/app/page.tsx
import type { Metadata } from 'next';

import { SITE_TITLE } from '../site-metadata';
import { CtaSection } from './components/cta-section';
import { FaqSection } from './components/faq-section';
import { HeroSection } from './components/hero-section';
import { HowItWorks } from './components/how-it-works';
import { PathCards } from './components/path-cards';
import { ProofSection } from './components/proof-section';

// The (public) layout's title.default would otherwise be wrapped in the panel root's
// '%s | یوزیفای' template (Next applies a parent template to a child's default).
// `absolute` keeps the title byte-identical to the baseline: SITE_TITLE alone.
export const metadata: Metadata = {
  title: { absolute: SITE_TITLE },
};

export default function HomePage() {
  return (
    <main className="flex flex-col">
      <HeroSection />
      <PathCards />
      <ProofSection />
      <HowItWorks />
      <FaqSection />
      <CtaSection />
    </main>
  );
}
