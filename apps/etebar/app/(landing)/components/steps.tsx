// مراحل عضویت — از جریان واقعی اپ (هر مرحله `source` در config دارد). Server Component.
// دسکتاپ: خط زمانی افقی با خط اتصال؛ موبایل: ستونی با خط عمودی در سمت شروع.
import type { LandingContent } from '@/config/landing'
import { faDigits, Section, SectionHeading } from './primitives'
import { landingIcons } from './icons'

export function StepsSection({ steps }: { steps: LandingContent['steps'] }) {
  const last = steps.items.length - 1
  return (
    <Section id="steps" labelledBy="steps-title">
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
                className={`relative z-10 grid size-12 shrink-0 place-items-center rounded-2xl text-white ring-4 ring-[var(--lk-paper)] lg:mb-6 ${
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
    </Section>
  )
}
