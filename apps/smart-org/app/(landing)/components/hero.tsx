// هیرو — Server Component. تیتر درشت گرادیانی + badge + دو CTA + موکاپ داشبورد. سبک ClickUp: بنفش/صورتی.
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

      <div className="container relative mx-auto max-w-5xl px-4 pb-16 pt-16 text-center md:pb-20 md:pt-24">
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

        {/* موکاپ داشبورد — پیش‌نمایش پنل سازمان هوشمند */}
        <div className={`${ENTER} delay-500 mx-auto mt-14 max-w-3xl`} aria-hidden>
          <div className={`overflow-hidden rounded-2xl border border-white/10 shadow-[0_32px_80px_-16px_rgba(0,0,0,0.6)] ${styles.mockup}`}>
            {/* نوار عنوان مرورگر */}
            <div className="flex items-center gap-2 border-b border-white/[0.08] bg-white/[0.04] px-4 py-2.5">
              <span className="size-2.5 rounded-full bg-red-500/60" />
              <span className="size-2.5 rounded-full bg-yellow-400/60" />
              <span className="size-2.5 rounded-full bg-green-500/60" />
              <span className="mx-auto rounded-md bg-white/[0.06] px-10 py-0.5 text-[10px] text-white/30">
                سازمان هوشمند — داشبورد
              </span>
            </div>

            {/* بدنه‌ی داشبورد */}
            <div className="flex" style={{ direction: 'rtl' }}>
              {/* سایدبار */}
              <div className="hidden w-14 shrink-0 flex-col items-center gap-3 border-l border-white/[0.06] bg-white/[0.03] py-4 md:flex">
                {['⬡', '⊞', '📋', '👥', '📊'].map((icon, i) => (
                  <span
                    key={i}
                    className={`flex size-8 items-center justify-center rounded-lg text-sm ${
                      i === 0
                        ? 'bg-[var(--so-purple)]/40 text-white'
                        : 'text-white/30 hover:text-white/50'
                    }`}
                  >
                    {icon}
                  </span>
                ))}
              </div>

              {/* محتوا */}
              <div className="flex flex-1 flex-col gap-3 p-4">
                {/* ردیف بالا: کارت‌های مدیر هوشمند */}
                <div className="grid grid-cols-3 gap-2.5">
                  {/* مدیر حقوقی */}
                  <div className="rounded-xl border border-white/[0.07] bg-white/[0.05] p-3">
                    <div className="mb-2 flex items-center gap-1.5">
                      <span className="size-1.5 rounded-full bg-green-400" />
                      <span className="text-[9px] font-semibold text-white/70">مدیر حقوقی</span>
                    </div>
                    <div className="mb-1.5 rounded-lg bg-white/[0.06] px-2 py-1.5 text-[8px] leading-relaxed text-white/50">
                      پیش‌نویس قرارداد خدمات نرم‌افزاری آماده شد. برای بررسی وارد شوید.
                    </div>
                    <div className="rounded bg-[var(--so-purple)]/30 px-2 py-0.5 text-center text-[8px] text-[var(--so-violet)]">
                      بررسی قرارداد
                    </div>
                  </div>

                  {/* مدیر منابع انسانی */}
                  <div className="rounded-xl border border-white/[0.07] bg-white/[0.05] p-3">
                    <div className="mb-2 flex items-center gap-1.5">
                      <span className="size-1.5 rounded-full bg-blue-400" />
                      <span className="text-[9px] font-semibold text-white/70">منابع انسانی</span>
                    </div>
                    <div className="space-y-1">
                      {['درخواست مرخصی — رضایی', 'ارزیابی عملکرد فصل'].map((t, i) => (
                        <div key={i} className="flex items-center gap-1.5 rounded bg-white/[0.04] px-2 py-1">
                          <span className={`size-1 rounded-full ${i === 0 ? 'bg-yellow-400' : 'bg-white/20'}`} />
                          <span className="text-[8px] text-white/50">{t}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* PMO */}
                  <div className="rounded-xl border border-white/[0.07] bg-white/[0.05] p-3">
                    <div className="mb-2 flex items-center gap-1.5">
                      <span className="size-1.5 rounded-full bg-pink-400" />
                      <span className="text-[9px] font-semibold text-white/70">مدیریت پروژه</span>
                    </div>
                    <div className="space-y-1.5">
                      {[
                        { label: 'بازطراحی وب‌سایت', pct: 72, color: 'var(--so-violet)' },
                        { label: 'استخدام توسعه‌دهنده', pct: 40, color: 'var(--so-pink)' },
                      ].map(({ label, pct, color }) => (
                        <div key={label}>
                          <div className="mb-0.5 flex justify-between text-[7px] text-white/40">
                            <span>{label}</span>
                            <span>{pct}٪</span>
                          </div>
                          <div className="h-1 overflow-hidden rounded-full bg-white/10">
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${pct}%`, background: color }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* ردیف پایین: چارت سازمانی */}
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.05] p-3">
                  <div className="mb-2 text-[9px] font-semibold text-white/50">چارت سازمانی</div>
                  <div className="flex flex-col items-center gap-1.5" style={{ direction: 'ltr' }}>
                    <div className="rounded-lg bg-[var(--so-purple)]/40 px-4 py-1 text-[8px] font-bold text-white/80">
                      مدیرعامل
                    </div>
                    <div className="flex gap-1">
                      <div className="h-3 w-px bg-white/15" style={{ marginInlineStart: '50%' }} />
                    </div>
                    <div className="flex gap-3">
                      {['معاونت فروش', 'معاونت فنی', 'معاونت مالی', 'منابع انسانی'].map((name) => (
                        <div
                          key={name}
                          className="rounded-md bg-white/[0.07] px-2 py-1 text-[7px] text-white/50"
                        >
                          {name}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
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
