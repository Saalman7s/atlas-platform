// بایگانی‌شده ۱۴۰۵/۰۷/۲۵ (کارت ۲ لندینگ، ETB-M1): شبکه‌ی «امکانات سامانه» در بخش «مراحل» ادغام شد
// (steps.tsx، نوار «در پنل شخصی شما» — config/landing.ts → panel). سه مورد تکراری با مراحل حذف شد.
// امکانات سامانه برای عضو — فقط ماژول‌های کارکن (هر مورد `source` در config دارد)؛ آنچه برای عضو هنوز
// بسته است با `soon` و برچسب «به‌زودی» می‌آید (سند §۲ تصمیم ۷). شبکه‌ی خانه‌خانه با خط ۱px. Server Component.
import type { LandingIcon } from '@/config/landing'
import { Section, SectionHeading } from '../primitives'
import { landingIcons } from '../icons'

export interface ArchivedFeaturesContent {
  eyebrow: string
  title: string
  intro: string
  items: { icon: LandingIcon; title: string; body: string; source: string; soon?: boolean }[]
}

export function FeaturesSection({ features, soonLabel }: { features: ArchivedFeaturesContent; soonLabel: string }) {
  return (
    <Section id="features" alt labelledBy="features-title">
      <SectionHeading headingId="features-title" eyebrow={features.eyebrow} title={features.title} intro={features.intro} />

      <ul className="grid gap-px overflow-hidden rounded-3xl border border-[var(--lk-line)] bg-[var(--lk-line)] sm:grid-cols-2 lg:grid-cols-4">
        {features.items.map((item) => {
          const Icon = landingIcons[item.icon]
          return (
            <li
              key={item.title}
              className={`group relative flex flex-col bg-[var(--lk-paper)] p-6 transition-colors md:p-7 ${
                item.soon ? 'bg-[var(--lk-paper-alt)]' : 'hover:bg-[var(--lk-paper-alt)]'
              }`}
            >
              <div className="mb-5 flex items-start justify-between gap-3">
                <span
                  className={`grid size-11 place-items-center rounded-xl transition-transform motion-safe:group-hover:-translate-y-0.5 ${
                    item.soon ? 'bg-[var(--lk-line)] text-[var(--lk-ink-muted)]' : 'bg-[var(--lk-blue-tint)] text-[var(--lk-blue)]'
                  }`}
                >
                  <Icon className="size-5" strokeWidth={2} aria-hidden />
                </span>
                {item.soon && (
                  <span className="rounded-full bg-[var(--lk-flame-tint)] px-2.5 py-1 text-xs font-bold text-[var(--lk-flame-text)]">
                    {soonLabel}
                  </span>
                )}
              </div>
              <h3 className={`mb-2 font-extrabold ${item.soon ? 'text-[var(--lk-ink-muted)]' : 'text-[var(--lk-ink)]'}`}>{item.title}</h3>
              <p className="text-[15px] leading-relaxed text-[var(--lk-ink-muted)]">{item.body}</p>
            </li>
          )
        })}
      </ul>
    </Section>
  )
}
