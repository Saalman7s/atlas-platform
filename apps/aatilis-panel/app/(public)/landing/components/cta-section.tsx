// Source: apps/onboarding-uzify/components/cta-section.tsx
import { Button } from '@atlas/ui';
import { t } from '@/lib/i18n/server-t';

export function CtaSection() {
  return (
    <section className="px-6 py-20">
      <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-4 rounded-2xl border border-primary/20 bg-gradient-to-b from-primary/10 to-transparent px-6 py-16 text-center">
        <h2 className="text-2xl font-bold text-foreground sm:text-3xl">
          {t('landing.cta.title')}
        </h2>
        <p className="max-w-md text-sm text-muted-foreground">
          {t('landing.cta.description')}
        </p>
        <Button size="lg" disabled className="mt-2">
          {t('landing.cta.button')}
        </Button>
        <a href="#faq" className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">
          {t('landing.cta.moreQuestions')}
        </a>
      </div>
    </section>
  );
}
