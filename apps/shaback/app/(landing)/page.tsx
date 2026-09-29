import { EitaaCTA } from './components/eitaa-cta';
import { AuthRedirect } from './components/auth-redirect';
import { LandingHeader } from './components/header';
import { HeroSection } from './components/hero';
import { PlatformsSection } from './components/platforms';
import { FeaturesSection } from './components/features';
import { EarlyAccessSection } from './components/early-access';
import { GallerySection } from './components/gallery';
import { StatsSection } from './components/stats';
import { TestimonialsSection } from './components/testimonials';
import { LandingFooter } from './components/footer';

export default function LandingPage() {
  return (
    <main className="w-full">
      <AuthRedirect />
      <LandingHeader />
      <HeroSection />
      <PlatformsSection />
      <FeaturesSection />
      <GallerySection />
      <StatsSection />
      <EarlyAccessSection />
      <TestimonialsSection />
      <LandingFooter />
      <EitaaCTA />
    </main>
  );
}
