// قهرمان (Hero) — Server Component؛ انیمیشن ورود با `tw-animate-css` (از قبل در
// globals.css ایمپورت شده، `@import "tw-animate-css"`) پیاده شده، نه با `motion` —
// رجوع به تصمیم وابستگی `motion` در انتهای page.tsx نوار پایین (bottom-nav.tsx).
// سمت چپ: مدار کارت‌های hero-orbit.tsx (۱۴۰۵/۰۷/۲۲)؛ ماکت قبلی پرونده‌ها در
// _archive/case-list-mockup.tsx بایگانی شد.
// تم روشن (۱۴۰۵/۰۷/۲۲، سبک clickup.com): تیتر بزرگ دورنگ (نیمه‌ی دوم خاکستری)، دکمه‌ی
// اصلی سرمه‌ای تیره با یادداشت کوچک کنارش، چیپ‌ها به‌صورت متن با تیک.
// هم‌خوان با مدار کارت‌ها (۱۴۰۵/۰۷/۲۲، خواسته‌ی سعید): همان زبان کارت‌ها روی متن هم می‌آید،
// یعنی سرمه‌ای و کرم توپُر، سایه‌ی نرم کارت‌ها و گوشه‌ی گرد. نیمه‌ی دوم تیتر طلایی است و تیک‌ها کاشی کوچک‌اند.
import Link from 'next/link'
import { Check, Scale } from 'lucide-react'
import { branding } from '@/config/branding'
import { HeroOrbit } from './hero-orbit'
import styles from './hero.module.css'
import { HERO_NIGHT, NIGHT_TOKENS } from './night-tokens'

// ورود پله‌پله‌ی ستون متن (tw-animate-css)؛ هر بلوک با تأخیر خودش. بی‌حرکت ⇒ بی انیمیشن.
const ENTER = 'animate-in fade-in slide-in-from-bottom-3 duration-700 ease-out fill-mode-both motion-reduce:animate-none'

const TRUST_CHIPS = ['سرور داخل ایران', 'تقویم شمسی', 'چندمستأجری امن']

// سایه‌ی کارت‌های مدار (hero-orbit.module.css)، با رنگ سرمه‌ای برند
const CARD_SHADOW = 'shadow-[0_10px_24px_-10px_color-mix(in_srgb,var(--lk-navy)_35%,transparent)]'
// کاشی‌ها یکی‌درمیان سرمه‌ای و کرم، مثل کارت‌های مدار
const TILE_TONES = [
  'bg-[var(--lk-navy)] text-[var(--lk-gold)] ring-1 ring-inset ring-[var(--lk-edge,transparent)]',
  'bg-[var(--lk-cream)] text-[var(--lk-navy)]',
]

export function HeroSection() {
  return (
    <section
      className="relative overflow-hidden bg-[var(--lk-paper)] pt-28 pb-16 md:pt-36 md:pb-24"
      style={HERO_NIGHT ? NIGHT_TOKENS : undefined}
    >
      <div className="container relative z-10 mx-auto max-w-6xl px-4">
        <div className="grid items-center gap-12 md:grid-cols-2">
          {/* متن */}
          <div className="text-right">
            <div className={`${ENTER} mb-7 inline-flex items-center gap-2.5 rounded-2xl bg-[var(--lk-cream)] py-1.5 ps-1.5 pe-4 text-sm font-semibold text-[var(--lk-navy)]`}>
              <span className="grid size-7 place-items-center rounded-[0.6rem] bg-[var(--lk-navy)] text-[var(--lk-gold)]">
                <Scale className="size-4" strokeWidth={1.8} aria-hidden />
              </span>
              سامانه‌ی مدیریت دفتر وکالت
            </div>

            <h1 className={`${ENTER} delay-100 mb-6 text-4xl font-extrabold leading-[1.25] text-[var(--lk-ink)] md:text-[3.4rem]`}>
              اداره‌ی دفتر وکالت را{' '}
              <span className={styles.shimmer}>ساده، دقیق و امن کنید</span>
            </h1>

            <p className={`${ENTER} delay-200 mb-9 max-w-lg text-lg leading-relaxed text-[var(--lk-ink-muted)]`}>
              {branding.description}
            </p>

            <div className={`${ENTER} delay-300 mb-9 flex flex-wrap items-center gap-x-5 gap-y-4`}>
              <a
                href="#features"
                className={`rounded-2xl bg-[var(--lk-ink)] px-7 py-3.5 text-lg font-bold text-[var(--lk-paper)] transition-opacity hover:opacity-85 ${CARD_SHADOW}`}
              >
                مشاهده‌ی امکانات
              </a>
              <Link
                href="/login"
                className={`rounded-2xl px-6 py-3.5 text-lg font-bold transition-opacity ${HERO_NIGHT ? 'bg-[var(--lk-navy)] text-[var(--lk-cream)] ring-1 ring-inset ring-[var(--lk-edge)]' : 'bg-[var(--lk-cream)] text-[var(--lk-navy)]'} hover:opacity-85 ${CARD_SHADOW}`}
              >
                ورود به حساب
              </Link>
            </div>

            <ul className="flex flex-wrap items-center gap-x-5 gap-y-2">
              {TRUST_CHIPS.map((chip, i) => (
                <li
                  key={chip}
                  className={`${ENTER} flex items-center gap-2 text-sm font-medium text-[var(--lk-ink)]`}
                  style={{ animationDelay: `${450 + i * 120}ms` }}
                >
                  <span className={`grid size-6 place-items-center rounded-lg ${TILE_TONES[i % 2]}`}>
                    <Check className="size-3.5" strokeWidth={2.4} aria-hidden />
                  </span>
                  {chip}
                </li>
              ))}
            </ul>
          </div>

          {/* مدار کارت‌ها */}
          <div className="animate-in fade-in duration-700">
            <HeroOrbit />
          </div>
        </div>
      </div>
    </section>
  )
}
