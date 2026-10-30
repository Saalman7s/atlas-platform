// هیرو — Server Component. ستون متن (نشان، تیتر دورنگ، پاراگراف، دو CTA/جزیره‌ی نشست) و کنارش
// کارت‌های نمادین سامانه (hero-card.tsx). ورود پله‌پله با tw-animate-css (از قبل در globals.css) و
// شناوری با hero.module.css — هر دو در prefers-reduced-motion خاموش‌اند.
//
// `session` از `getLandingContent()` همین‌جا خوانده می‌شود، نه prop ی تازه از page.tsx — همان دلیل
// header.tsx: page.tsx مسیر مالکیتی این کارت نیست، و getLandingContent() بی I/O است.
import { getLandingContent, type LandingContent } from '@/config/landing'
import { CtaButton, DraftBadge } from './primitives'
import { HeroCard } from './hero-card'
import { HeroSession } from './session/hero-session'
import styles from './hero.module.css'

const ENTER = 'animate-in fade-in slide-in-from-bottom-3 duration-700 ease-out fill-mode-both motion-reduce:animate-none'

export function HeroSection({
  hero,
  draftLabel,
  soonLabel,
}: {
  hero: LandingContent['hero']
  draftLabel: string
  soonLabel: string
}) {
  const { session } = getLandingContent()
  return (
    <section id="hero" aria-labelledby="hero-title" className={`relative overflow-hidden text-white ${styles.backdrop}`}>
      <div className={`pointer-events-none absolute inset-0 ${styles.grid}`} aria-hidden />

      <div className="container relative mx-auto grid max-w-6xl items-center gap-14 px-4 pb-20 pt-14 md:pb-28 md:pt-20 lg:grid-cols-[1.1fr_1fr] lg:gap-10">
        <div>
          <p className={`${ENTER} mb-7 inline-flex flex-wrap items-center gap-3`}>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-sm font-medium text-white/85">
              <span className={`size-2 rounded-full bg-[var(--lk-flame)] ${styles.pulse}`} aria-hidden />
              {hero.badge}
            </span>
            <DraftBadge draft={hero.draft} label={draftLabel} />
          </p>

          <h1
            id="hero-title"
            className={`${ENTER} delay-100 mb-6 text-[2.35rem] font-extrabold leading-[1.25] sm:text-5xl lg:text-[3.4rem]`}
          >
            {hero.titleLead}{' '}
            {/* نیمه‌ی دوم شعار در خط خودش، مثل پوسترها (فاصله‌ی قبلش در HTML می‌ماند: متن شعار پیوسته خوانده می‌شود) */}
            <span className="block text-[var(--lk-blue-soft)]">{hero.titleHighlight}</span>
          </h1>

          <p className={`${ENTER} delay-200 mb-10 max-w-xl text-lg leading-[1.9] text-white/75`}>{hero.body}</p>

          <div className={`${ENTER} delay-300 flex flex-wrap items-center gap-3.5`}>
            <HeroSession
              guest={
                <>
                  {/* اصلی: خرید سهام · دوم: عضویت در سامانه اعتبار (کسر از حقوق) — فعلاً «به‌زودی»
                      (سعید ۱۴۰۵/۰۷/۲۵). دکمه‌ی سوم حالت واردشده کار بسته‌ی credit-module-toggle است. */}
                  <CtaButton cta={hero.primaryCta} soonLabel={soonLabel} variant="primary" />
                  <CtaButton cta={hero.secondaryCta} soonLabel={soonLabel} variant="onDark" />
                </>
              }
              labels={session}
              soonLabel={soonLabel}
            />
          </div>
        </div>

        <div className="animate-in fade-in zoom-in-95 delay-200 duration-700 fill-mode-both motion-reduce:animate-none">
          <HeroCard card={hero.card} />
        </div>
      </div>
    </section>
  )
}
