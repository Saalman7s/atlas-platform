// مراحل عضویت و خرید سهام — از جریان واقعی اپ (هر مرحله `source` در config دارد). Server Component.
// دسکتاپ: خط زمانی افقی با خط اتصال؛ موبایل: ستونی با خط عمودی در سمت شروع.
// زیر آن «در پنل شخصی شما»: امکانات کارکن پنل عضو (بخش «امکانات» کارت ۱ این‌جا ادغام شد —
// _archive/features.tsx)؛ آنچه برای عضو هنوز بسته است برچسب «به‌زودی» دارد (سند §۲ تصمیم ۷).
import type { LandingContent } from '@/config/landing'
import { faDigits, Section, SectionHeading, StatusPill } from './primitives'
import { landingIcons } from './icons'

export function StepsSection({
  steps,
  panel,
  soonLabel,
}: {
  steps: LandingContent['steps']
  panel: LandingContent['panel']
  soonLabel: string
}) {
  const last = steps.items.length - 1
  return (
    <Section id="steps" alt labelledBy="steps-title">
      <SectionHeading headingId="steps-title" eyebrow={steps.eyebrow} title={steps.title} intro={steps.intro} />

      <ol className="grid gap-8 lg:auto-cols-fr lg:grid-flow-col lg:gap-6">
        {steps.items.map((step, i) => {
          const Icon = landingIcons[step.icon]
          const isLast = i === last
          return (
            <li key={step.title} className="relative flex gap-5 lg:flex-col lg:gap-0">
              {/* خط اتصال به مرحله‌ی بعد — موبایل عمودی، دسکتاپ افقی */}
              {!isLast && (
                <span
                  className="absolute start-6 top-14 -bottom-8 w-px bg-[var(--lk-line)] lg:-end-6 lg:start-14 lg:top-6 lg:bottom-auto lg:h-px lg:w-auto"
                  aria-hidden
                />
              )}
              <span
                className={`relative z-10 grid size-12 shrink-0 place-items-center rounded-2xl text-white ring-4 ring-[var(--lk-paper-alt)] lg:mb-6 ${
                  isLast ? 'bg-[var(--lk-flame-text)]' : 'bg-[var(--lk-blue)]'
                }`}
              >
                <Icon className="size-5" strokeWidth={2.2} aria-hidden />
              </span>
              <div className="pt-1 lg:pt-0">
                <p className="mb-1.5 text-sm font-bold text-[var(--lk-ink-muted)]">{faDigits(i + 1)}</p>
                <h3 className="mb-2 text-lg font-extrabold text-[var(--lk-ink)]">{step.title}</h3>
                <p className="leading-relaxed text-[var(--lk-ink-muted)]">{step.body}</p>
              </div>
            </li>
          )
        })}
      </ol>

      <div className="mt-16 rounded-3xl border border-[var(--lk-line)] bg-[var(--lk-paper)] p-6 md:mt-20 md:p-8">
        <h3 className="mb-6 flex items-center gap-3 text-sm font-bold text-[var(--lk-blue)]">
          <span className="h-0.5 w-6 rounded-full bg-[var(--lk-flame)]" aria-hidden />
          {panel.title}
        </h3>
        <ul className="grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-5 lg:gap-x-6">
          {panel.items.map((item) => {
            const Icon = landingIcons[item.icon]
            return (
              <li key={item.title} className="flex gap-3.5 lg:flex-col lg:gap-0">
                <div className="flex shrink-0 items-start justify-between gap-2 lg:mb-4">
                  <span
                    className={`grid size-10 place-items-center rounded-xl ${
                      item.soon ? 'bg-[var(--lk-line)] text-[var(--lk-ink-muted)]' : 'bg-[var(--lk-blue-tint)] text-[var(--lk-blue)]'
                    }`}
                  >
                    <Icon className="size-[18px]" strokeWidth={2} aria-hidden />
                  </span>
                  {item.soon && (
                    <span className="hidden lg:inline-flex">
                      <StatusPill tone="soon" label={soonLabel} />
                    </span>
                  )}
                </div>
                <div>
                  <h4 className={`mb-1 flex flex-wrap items-center gap-2 font-extrabold ${item.soon ? 'text-[var(--lk-ink-muted)]' : 'text-[var(--lk-ink)]'}`}>
                    {item.title}
                    {item.soon && (
                      <span className="lg:hidden">
                        <StatusPill tone="soon" label={soonLabel} />
                      </span>
                    )}
                  </h4>
                  <p className="text-sm leading-relaxed text-[var(--lk-ink-muted)]">{item.body}</p>
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </Section>
  )
}
