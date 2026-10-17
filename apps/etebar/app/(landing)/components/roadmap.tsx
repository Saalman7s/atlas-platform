// شش محور توسعه‌ی تعاونی — اطلاعیه‌ی ۱ و پوستر «۶ گام راهبردی برای تحول تعاونی». هر محور برچسب
// «در برنامه» دارد: برنامه است، نه امکان امروز (سند §۲ تصمیم ۷). کنار سرتیتر، «چرا به تحول نیاز داریم؟».
// Server Component.
import type { LandingContent } from '@/config/landing'
import { ACCENT, faDigits, Section, SectionHeading, StatusPill } from './primitives'
import { landingIcons } from './icons'

export function RoadmapSection({ roadmap }: { roadmap: NonNullable<LandingContent['roadmap']> }) {
  return (
    <Section id="roadmap" labelledBy="roadmap-title">
      <div className="grid gap-x-16 lg:grid-cols-[1fr_1fr]">
        <SectionHeading headingId="roadmap-title" eyebrow={roadmap.eyebrow} title={roadmap.title} intro={roadmap.intro} />
        <div className="mb-12 self-end rounded-3xl border border-[var(--lk-line)] bg-[var(--lk-paper-alt)] p-6 md:mb-16 md:p-7">
          <h3 className="mb-2.5 font-extrabold text-[var(--lk-ink)]">{roadmap.why.title}</h3>
          <p className="leading-[1.9] text-[var(--lk-ink-muted)]">{roadmap.why.body}</p>
        </div>
      </div>

      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
        {roadmap.items.map((item, i) => {
          const Icon = landingIcons[item.icon]
          const accent = ACCENT[i % 2 === 0 ? 'blue' : 'flame']
          return (
            <li
              key={item.title}
              className="group relative flex gap-5 overflow-hidden rounded-3xl border border-[var(--lk-line)] bg-[var(--lk-paper)] p-6 transition-colors hover:border-[var(--lk-blue)]/30 md:p-7"
            >
              <span className={`absolute inset-y-0 start-0 w-1 ${accent.bar}`} aria-hidden />
              <span className={`text-5xl font-black leading-none ${accent.text}`} aria-hidden>
                {faDigits(i + 1)}
              </span>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <span className={`grid size-10 place-items-center rounded-xl ${accent.tint}`}>
                    <Icon className="size-5" strokeWidth={2} aria-hidden />
                  </span>
                  <StatusPill tone="planned" label={roadmap.plannedLabel} />
                </div>
                <h3 className="font-bold leading-[1.75] text-[var(--lk-ink)]">{item.title}</h3>
              </div>
            </li>
          )
        })}
      </ol>
    </Section>
  )
}
