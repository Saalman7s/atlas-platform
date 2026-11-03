// فراخوان پایانی — Server Component. پنل بنفش عمیق با گرادیان صورتی. سبک ClickUp.
import type { LandingContent } from '@/config/landing'
import { CtaButton } from './primitives'

export function CtaSection({ cta }: { cta: LandingContent['cta'] }) {
  return (
    <section aria-labelledby="cta-title" className="bg-[var(--so-paper)] px-4 pb-16 pt-4 md:pb-24">
      <div className="mx-auto max-w-6xl">
        <div
          className="relative overflow-hidden rounded-3xl px-6 py-16 text-center text-white md:px-16 md:py-24"
          style={{
            background:
              'radial-gradient(ellipse 70% 90% at 50% 130%, color-mix(in srgb, var(--so-pink) 55%, transparent), transparent 65%),' +
              'radial-gradient(ellipse 55% 65% at 100% -15%, color-mix(in srgb, var(--so-purple) 80%, transparent), transparent 65%),' +
              'var(--so-deep)',
          }}
        >
          {/* شبکه‌ی خطوط محو */}
          <div
            className="pointer-events-none absolute inset-0 opacity-30"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgb(255 255 255 / 0.04) 1px, transparent 1px),' +
                'linear-gradient(to bottom, rgb(255 255 255 / 0.04) 1px, transparent 1px)',
              backgroundSize: '64px 64px',
            }}
            aria-hidden
          />

          <h2
            id="cta-title"
            className="relative mx-auto mb-5 max-w-2xl text-3xl font-extrabold leading-[1.3] md:text-5xl"
          >
            {cta.title}
          </h2>
          <p className="relative mx-auto mb-10 max-w-lg text-lg leading-relaxed text-white/70">
            {cta.body}
          </p>
          <div className="relative flex flex-wrap items-center justify-center gap-4">
            <CtaButton cta={cta.primary} variant="primary" size="lg" />
            <CtaButton cta={cta.secondary} variant="onDark" size="lg" />
          </div>
        </div>
      </div>
    </section>
  )
}
