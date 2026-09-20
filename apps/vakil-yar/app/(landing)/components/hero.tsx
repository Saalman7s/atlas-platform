// قهرمان (Hero) — Server Component؛ انیمیشن ورود با `tw-animate-css` (از قبل در
// globals.css ایمپورت شده، `@import "tw-animate-css"`) پیاده شده، نه با `motion` —
// رجوع به تصمیم وابستگی `motion` در انتهای page.tsx نوار پایین (bottom-nav.tsx).
// نمای سمت چپ یک ماکت تصویری از پیشخوان واقعی است (نه اسکرین‌شات) — چون هیچ عکس واقعی
// در دسترس این نشست نبود؛ ستون‌ها و برچسب‌ها با فیلدهای واقعی پرونده (بند ۴ اسکیمای
// S1-H) مطابقت دارند تا گمراه‌کننده نباشد.
import Link from 'next/link'
import { branding } from '@/config/branding'

const TRUST_CHIPS = ['سرور داخل ایران', 'تقویم شمسی', 'چندمستأجری امن']

const MOCK_CASES = [
  { number: '۱۴۰۴۰۲۱۱۸', client: 'شرکت آریا صنعت', status: 'در جریان', statusColor: 'var(--lk-gold)' },
  { number: '۱۴۰۴۰۱۰۹۲', client: 'خانم رحیمی', status: 'مختومه', statusColor: 'var(--lk-teal)' },
  { number: '۱۴۰۳۱۲۰۴۵', client: 'آقای نوروزی', status: 'در جریان', statusColor: 'var(--lk-gold)' },
]

export function HeroSection() {
  return (
    <section className="relative overflow-hidden pt-28 pb-16 md:pt-36 md:pb-24">
      <div className="container relative z-10 mx-auto max-w-6xl px-4">
        <div className="grid items-center gap-12 md:grid-cols-2">
          {/* متن */}
          <div className="animate-in fade-in slide-in-from-bottom-4 text-right duration-700">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-[var(--lk-cream)]/10 px-4 py-1.5 text-sm text-[var(--lk-cream)]/90">
              <span className="size-2 rounded-full bg-[var(--lk-gold)]" />
              سامانه‌ی مدیریت دفتر وکالت
            </div>

            <h1 className="mb-6 text-3xl font-bold leading-tight text-[var(--lk-cream)] md:text-5xl">
              اداره‌ی دفتر وکالت را{' '}
              <span className="text-[var(--lk-gold)]">ساده</span>،{' '}
              <span className="text-[var(--lk-gold)]">دقیق</span> و{' '}
              <span className="text-[var(--lk-gold)]">امن</span> کنید
            </h1>

            <p className="mb-8 max-w-lg text-lg leading-relaxed text-[var(--lk-cream)]/75">
              {branding.description}
            </p>

            <div className="mb-10 flex flex-wrap gap-4">
              <a
                href="#features"
                className="rounded-full bg-[var(--lk-gold)] px-8 py-3.5 font-bold text-[var(--lk-navy)] shadow-lg shadow-[var(--lk-gold)]/20 transition-transform hover:scale-[1.02]"
              >
                مشاهده‌ی امکانات
              </a>
              <Link
                href="/login"
                className="rounded-full border-2 border-[var(--lk-cream)]/30 px-8 py-3.5 font-medium text-[var(--lk-cream)] transition-colors hover:bg-[var(--lk-cream)]/10"
              >
                ورود به حساب
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {TRUST_CHIPS.map((chip) => (
                <span
                  key={chip}
                  className="rounded-full border border-[var(--lk-cream)]/15 px-3.5 py-1.5 text-xs text-[var(--lk-cream)]/70"
                >
                  {chip}
                </span>
              ))}
            </div>
          </div>

          {/* ماکت پیشخوان */}
          <div className="animate-in fade-in slide-in-from-bottom-8 delay-150 duration-700">
            <div className="rounded-2xl border border-[var(--lk-cream)]/10 bg-[var(--lk-navy-elevated)] p-2 shadow-2xl shadow-black/40">
              {/* نوار عنوان شبه‌مرورگر */}
              <div className="flex items-center gap-1.5 px-3 py-2.5">
                <span className="size-2.5 rounded-full bg-[var(--lk-cream)]/20" />
                <span className="size-2.5 rounded-full bg-[var(--lk-cream)]/20" />
                <span className="size-2.5 rounded-full bg-[var(--lk-cream)]/20" />
              </div>
              <div className="rounded-xl bg-[var(--lk-navy)] p-4">
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-sm font-bold text-[var(--lk-cream)]">پرونده‌ها</span>
                  <span className="rounded-full bg-[var(--lk-gold)]/15 px-2.5 py-1 text-[11px] text-[var(--lk-gold)]">
                    ۷ پرونده‌ی فعال
                  </span>
                </div>
                <div className="space-y-2">
                  {MOCK_CASES.map((c) => (
                    <div
                      key={c.number}
                      className="flex items-center justify-between rounded-lg bg-[var(--lk-cream)]/[0.04] px-3 py-2.5"
                    >
                      <div className="text-right">
                        <div className="text-xs font-medium text-[var(--lk-cream)]/90">{c.client}</div>
                        <div className="text-[11px] text-[var(--lk-cream)]/50">شماره {c.number}</div>
                      </div>
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                        style={{ color: c.statusColor, backgroundColor: 'color-mix(in srgb, ' + c.statusColor + ' 15%, transparent)' }}
                      >
                        {c.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <p className="mt-3 text-center text-xs text-[var(--lk-cream)]/40">نمایی از پیشخوان مدیریت پرونده</p>
          </div>
        </div>
      </div>

      {/* گرادیان تزئینی پس‌زمینه */}
      <div
        className="pointer-events-none absolute inset-0 -z-10 opacity-40"
        style={{
          background:
            'radial-gradient(ellipse 60% 50% at 50% 0%, color-mix(in srgb, var(--lk-gold) 15%, transparent), transparent)',
        }}
      />
    </section>
  )
}
