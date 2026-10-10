// Source: apps/onboarding-uzify/components/faq-section.tsx
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@atlas/ui';
import { t, tCount } from '@/lib/i18n/server-t';

const FAQS = Array.from({ length: tCount('landing.faq.items') }, (_, i) => ({
  q: t(`landing.faq.items.${i}.q`),
  a: t(`landing.faq.items.${i}.a`),
}));

export function FaqSection() {
  return (
    <section id="faq" className="mx-auto w-full max-w-2xl scroll-mt-20 px-6 py-16">
      <h2 className="mb-8 text-center text-2xl font-bold text-foreground sm:text-3xl">
        {t('landing.faq.title')}
      </h2>
      <Accordion type="single" collapsible className="rounded-xl border border-border bg-card px-2">
        {FAQS.map((item, i) => (
          <AccordionItem key={item.q} value={`item-${i}`}>
            <AccordionTrigger className="text-start text-base font-medium">
              {item.q}
            </AccordionTrigger>
            <AccordionContent className="text-sm text-muted-foreground">
              {item.a}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
