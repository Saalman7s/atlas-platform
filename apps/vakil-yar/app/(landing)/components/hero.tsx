// قهرمان (Hero) — Server Component؛ انیمیشن ورود با `tw-animate-css` (از قبل در
// globals.css ایمپورت شده، `@import "tw-animate-css"`) پیاده شده، نه با `motion` —
// رجوع به تصمیم وابستگی `motion` در انتهای page.tsx نوار پایین (bottom-nav.tsx).
// سمت چپ: مدار کارت‌های hero-orbit.tsx (۱۴۰۵/۰۷/۲۲)؛ ماکت قبلی پرونده‌ها در
// _archive/case-list-mockup.tsx بایگانی شد.
// تم روشن (۱۴۰۵/۰۷/۲۲، سبک clickup.com): تیتر بزرگ دورنگ (نیمه‌ی دوم خاکستری)، دکمه‌ی
// اصلی سرمه‌ای تیره با یادداشت کوچک کنارش، چیپ‌ها به‌صورت متن با تیک.
import Link from 'next/link'
import { Check } from 'lucide-react'
import { branding } from '@/config/branding'
import { HeroOrbit } from './hero-orbit'

const TRUST_CHIPS = ['سرور داخل ایران', 'تقویم شمسی', 'چندمستأجری امن']

export function HeroSection() {
  return (
    <section className="relative overflow-hidden pt-28 pb-16 md:pt-36 md:pb-24">
      <div className="container relative z-10 mx-auto max-w-6xl px-4">
        <div className="grid items-center gap-12 md:grid-cols-2">
          {/* متن */}
          <div className="animate-in fade-in slide-in-from-bottom-4 text-right duration-700">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[var(--lk-line)] px-3.5 py-1.5 text-sm font-medium text-[var(--lk-ink)]">
              <span className="size-2 rounded-full bg-[var(--lk-gold)]" />
              سامانه‌ی مدیریت دفتر وکالت
            </div>

            <h1 className="mb-6 text-4xl font-extrabold leading-[1.25] text-[var(--lk-ink)] md:text-[3.4rem]">
              اداره‌ی دفتر وکالت را{' '}
              <span className="text-[var(--lk-ink-muted)]/80">ساده، دقیق و امن کنید</span>
            </h1>

            <p className="mb-9 max-w-lg text-lg leading-relaxed text-[var(--lk-ink-muted)]">
              {branding.description}
            </p>

            <div className="mb-9 flex flex-wrap items-center gap-x-5 gap-y-4">
              <a
                href="#features"
                className="rounded-xl bg-[var(--lk-ink)] px-7 py-3.5 text-lg font-bold text-[var(--lk-paper)] transition-opacity hover:opacity-85"
              >
                مشاهده‌ی امکانات
              </a>
              <Link
                href="/login"
                className="text-sm font-semibold text-[var(--lk-ink)] underline-offset-4 hover:underline"
              >
                ورود به حساب ←
              </Link>
            </div>

            <ul className="flex flex-wrap items-center gap-x-5 gap-y-2">
              {TRUST_CHIPS.map((chip) => (
                <li key={chip} className="flex items-center gap-1.5 text-sm text-[var(--lk-ink-muted)]">
                  <Check className="size-4 text-[var(--lk-accent)]" />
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
