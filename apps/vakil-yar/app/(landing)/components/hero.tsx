// قهرمان (Hero) — Server Component؛ انیمیشن ورود با `tw-animate-css` (از قبل در
// globals.css ایمپورت شده، `@import "tw-animate-css"`) پیاده شده، نه با `motion` —
// رجوع به تصمیم وابستگی `motion` در انتهای page.tsx نوار پایین (bottom-nav.tsx).
// سمت چپ: مدار کارت‌های hero-orbit.tsx (۱۴۰۵/۰۷/۲۲)؛ ماکت قبلی پرونده‌ها در
// _archive/case-list-mockup.tsx بایگانی شد.
// تم روشن (۱۴۰۵/۰۷/۲۲، سبک clickup.com): تیتر بزرگ دورنگ (نیمه‌ی دوم خاکستری)، دکمه‌ی
// اصلی سرمه‌ای تیره با یادداشت کوچک کنارش، چیپ‌ها به‌صورت متن با تیک.
// هم‌خوان با مدار کارت‌ها (۱۴۰۵/۰۷/۲۲، خواسته‌ی سعید): همان زبان کارت‌ها روی متن هم می‌آید،
// یعنی سرمه‌ای و کرم توپُر، سایه‌ی نرم کارت‌ها و گوشه‌ی گرد. نیمه‌ی دوم تیتر طلایی است.
// سه نشان اعتماد زیر دکمه‌ها در _archive/hero-trust-chips.tsx است.
import Link from 'next/link'
import { Scale } from 'lucide-react'
import { branding } from '@/config/branding'
import { HeroHorizon } from './hero-horizon'
import { HeroOrbit } from './hero-orbit'
import { LightBeam, NightBackdrop } from './night-backdrop'
import styles from './hero.module.css'
import { HERO_NIGHT, NIGHT_TOKENS } from './night-tokens'

// ورود پله‌پله‌ی ستون متن (tw-animate-css)؛ هر بلوک با تأخیر خودش. بی‌حرکت ⇒ بی انیمیشن.
const ENTER = 'animate-in fade-in slide-in-from-bottom-3 duration-700 ease-out fill-mode-both motion-reduce:animate-none'

// سایه‌ی کارت‌های مدار (hero-orbit.module.css)، با رنگ سرمه‌ای برند
const CARD_SHADOW = 'shadow-[0_10px_24px_-10px_color-mix(in_srgb,var(--lk-navy)_35%,transparent)]'

const HERO_SPARKS = [
  { top: '14%', right: '6%', size: 5 }, { top: '22%', right: '46%', size: 3 }, { top: '70%', right: '52%', size: 3 },
  { top: '12%', right: '88%', size: 4 }, { top: '80%', right: '10%', size: 3 },
]

export function HeroSection() {
  return (
    <section
      id="hero"
      // تمام‌صفحه (svh تا نوار آدرس موبایل پرش نسازد)؛ پایین جای افق را باز می‌گذارد
      className="relative flex min-h-svh items-center overflow-hidden bg-[var(--lk-paper)] pt-16 pb-24 md:pt-20 md:pb-32"
      style={HERO_NIGHT ? NIGHT_TOKENS : undefined}
    >
      {/* زبان تیره‌ی فیگمای FAQ Dark Mode (۱۴۰۵/۰۷/۲۳): شبکه‌ی محو، هاله و نقطه‌های طلایی */}
      {HERO_NIGHT && <NightBackdrop glowAt="25% 55%" sparks={HERO_SPARKS} />}
      <div className="container relative z-10 mx-auto max-w-6xl px-4">
        <div className="grid items-center gap-12 md:grid-cols-2">
          {/* متن */}
          <div className="text-right">
            {/* نام برند، بزرگ — هدر تا پایان هیرو پنهان است (۱۴۰۵/۰۷/۲۲) */}
            <p className={`${ENTER} mb-8 inline-flex items-center gap-3 text-3xl font-extrabold text-[var(--lk-ink)] md:text-4xl`}>
              <span className="grid size-11 place-items-center rounded-xl bg-[var(--lk-navy)] text-[var(--lk-gold)] ring-1 ring-inset ring-[var(--lk-edge,transparent)] md:size-12">
                <Scale className="size-6" strokeWidth={1.8} aria-hidden />
              </span>
              {branding.name}
            </p>

            <h1 className={`${ENTER} delay-100 mb-6 text-4xl font-extrabold leading-[1.25] text-[var(--lk-ink)] md:text-[3.4rem]`}>
              اداره‌ی دفتر وکالت را{' '}
              <span className={styles.shimmer}>ساده، دقیق و امن کنید</span>
            </h1>

            <p className={`${ENTER} delay-200 mb-9 max-w-lg text-lg leading-relaxed text-[var(--lk-ink-muted)]`}>
              {branding.description}
            </p>

            <div className={`${ENTER} delay-300 flex flex-wrap items-center gap-x-5 gap-y-4`}>
              {/* ورود اول (راست) و سبز؛ «مشاهده‌ی امکانات» طلایی روی مشکی (سعید ۱۴۰۵/۰۷/۲۲) */}
              <Link
                href="/login"
                className={`rounded-2xl bg-[var(--lk-cream)] px-6 py-3.5 text-lg font-bold text-[var(--lk-navy)] transition-opacity hover:opacity-85 ${CARD_SHADOW}`}
              >
                ورود به حساب
              </Link>
              <a
                href="#features"
                className={`rounded-2xl px-7 py-3.5 text-lg font-bold transition-opacity hover:opacity-85 ${HERO_NIGHT ? 'bg-[var(--lk-gold)] text-[var(--lk-navy)]' : 'bg-[var(--lk-ink)] text-[var(--lk-paper)]'} ${CARD_SHADOW}`}
              >
                مشاهده‌ی امکانات
              </a>
            </div>

          </div>

          {/* مدار کارت‌ها */}
          <div className="relative animate-in fade-in duration-700">
            {/* باریکه‌ی نور روی مدار کارت‌ها */}
            {HERO_NIGHT && (
              <div className="absolute inset-x-0 top-0" aria-hidden>
                <LightBeam height="h-[40vh]" />
              </div>
            )}
            <HeroOrbit />
          </div>
        </div>
      </div>
      <HeroHorizon />
    </section>
  )
}
