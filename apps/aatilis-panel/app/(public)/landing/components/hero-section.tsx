// Source: apps/onboarding-uzify/components/hero-section.tsx
import { Button } from '@atlas/ui';
import { HeroVisual } from './hero-visual';

export function HeroSection() {
  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[32rem] bg-gradient-to-b from-primary/5 to-transparent"
      />
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-14 px-6 py-20 lg:flex-row lg:items-center lg:gap-10 lg:py-28">
        <div className="flex w-full flex-col items-center gap-6 text-center lg:w-auto lg:flex-1 lg:items-start lg:text-start">
          <span className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            یوزیفای
          </span>
          <h1 className="max-w-xl text-4xl font-extrabold tracking-tight text-balance text-foreground sm:text-5xl">
            ساخت و میزبانی سایت با هوش مصنوعی
          </h1>
          <p className="max-w-lg text-base text-pretty text-muted-foreground sm:text-lg">
            بگویید کسب‌وکارتان چیست، سایتتان را با کمک هوش مصنوعی بسازید — روی
            وردپرس، با کدنویسی اختصاصی، یا با انتقال سایت فعلی‌تان.
          </p>
          <Button size="lg" disabled>
            شروع کنید (به‌زودی)
          </Button>
        </div>

        <div className="flex w-full justify-center lg:w-auto lg:flex-1 lg:justify-end">
          <HeroVisual />
        </div>
      </div>
    </section>
  );
}
