// Source: apps/onboarding-uzify/app/page.tsx
import { CtaSection } from './components/cta-section';
import { FaqSection } from './components/faq-section';
import { HeroSection } from './components/hero-section';
import { HowItWorks } from './components/how-it-works';
import { PathCards } from './components/path-cards';
import { ProofSection } from './components/proof-section';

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
