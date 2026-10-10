// Source: apps/onboarding-uzify/components/cta-section.tsx
import { Button } from '@atlas/ui';

export function CtaSection() {
  return (
    <section className="px-6 py-20">
      <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-4 rounded-2xl border border-primary/20 bg-gradient-to-b from-primary/10 to-transparent px-6 py-16 text-center">
        <h2 className="text-2xl font-bold text-foreground sm:text-3xl">
          آماده‌اید شروع کنید؟
        </h2>
        <p className="max-w-md text-sm text-muted-foreground">
          به‌زودی می‌توانید مستقیم از همین‌جا سایت اولتان را بسازید.
        </p>
        <Button size="lg" disabled className="mt-2">
          شروع کنید (به‌زودی)
        </Button>
        <a href="#faq" className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">
          سوال بیشتری دارید؟
        </a>
      </div>
    </section>
  );
}
