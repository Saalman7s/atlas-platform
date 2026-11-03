// هیرو — Server Component. تیتر درشت گرادیانی + badge + دو CTA. سبک ClickUp: بنفش/صورتی.
// انیمیشن ورود با tw-animate-css (در globals.css). گرادیان پس‌زمینه در hero.module.css.
import type { LandingContent } from '@/config/landing'
import { CtaButton } from './primitives'
import styles from './hero.module.css'

const ENTER =
  'animate-in fade-in slide-in-from-bottom-3 duration-700 ease-out fill-mode-both motion-reduce:animate-none'

export function HeroSection({ hero }: { hero: LandingContent['hero'] }) {
  return (
    <section
      id="hero"
      aria-labelledby="hero-title"
      className={`relative overflow-hidden text-white ${styles.backdrop}`}
    >
      {/* شبکه‌ی خطوط محو پس‌زمینه */}
      <div className={`pointer-events-none absolute inset-0 ${styles.grid}`} aria-hidden />

      {/* گرادیان شعله‌ای بالا-راست و بنفشی پایین-چپ */}
      <div
        className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full blur-3xl"
        style={{ background: 'radial-gradient(circle, color-mix(in srgb, var(--so-pink) 25%, transparent), transparent 70%)' }}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -bottom-24 -left-24 size-96 rounded-full blur-3xl"
        style={{ background: 'radial-gradient(circle, color-mix(in srgb, var(--so-purple) 30%, transparent), transparent 70%)' }}
        aria-hidden
      />

      <div className="container relative mx-auto max-w-5xl px-4 pb-24 pt-16 text-center md:pb-32 md:pt-24">
        {/* badge */}
        <p className={`${ENTER} mb-8`}>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-4 py-1.5 text-sm font-medium text-white/85">
            <span className={`size-2 shrink-0 rounded-full bg-[var(--so-pink)] ${styles.pulse}`} aria-hidden />
            {hero.badge}
          </span>
        </p>

        {/* تیتر */}
        <h1
          id="hero-title"
          className={`${ENTER} delay-100 mb-6 text-[2.6rem] font-extrabold leading-[1.2] sm:text-5xl lg:text-[4rem]`}
        >
          {hero.titleLead}{' '}
          <span
            className="block"
            style={{
              background: 'linear-gradient(90deg, var(--so-violet), var(--so-pink))',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            {hero.titleHighlight}
          </span>
        </h1>

        {/* توضیح */}
        <p className={`${ENTER} delay-200 mx-auto mb-10 max-w-xl text-lg leading-[1.9] text-white/70 md:text-xl`}>
          {hero.body}
        </p>

        {/* دکمه‌ها */}
        <div className={`${ENTER} delay-300 flex flex-wrap items-center justify-center gap-4`}>
          <CtaButton cta={hero.primaryCta} variant="primary" size="lg" />
          <CtaButton cta={hero.secondaryCta} variant="onDark" size="lg" />
        </div>

        {/* موج پایین برای انتقال روان به بخش بعد */}
        <div
          className="pointer-events-none absolute bottom-0 left-0 right-0 h-16"
          style={{
            background: 'linear-gradient(to bottom, transparent, var(--so-paper))',
          }}
          aria-hidden
        />
      </div>
    </section>
  )
}
