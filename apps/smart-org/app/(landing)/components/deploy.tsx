// بخش استقرار — Server Component. سه کارت افقی روی زمینه‌ی روشن.
import type { LandingContent } from '@/config/landing'
import { ICON_MAP } from './icons'
import { SectionHeading, Section } from './primitives'

export function DeploySection({ deploy }: { deploy: LandingContent['deploy'] }) {
  return (
    <Section id="deploy" labelledBy="deploy-title">
      <SectionHeading
        eyebrow={deploy.eyebrow}
        title={deploy.title}
        intro={deploy.intro}
        center
        headingId="deploy-title"
      />
      <div className="grid gap-6 md:grid-cols-3">
        {deploy.items.map((item, i) => {
          const Icon = ICON_MAP[item.icon]
          return (
            <div
              key={item.title}
              className="relative flex flex-col gap-4 overflow-hidden rounded-2xl border border-[var(--so-line)] bg-[var(--so-paper-alt)] p-7"
            >
              {/* شماره */}
              <span
                className="absolute left-6 top-6 text-5xl font-black leading-none text-[var(--so-purple)]/10"
                aria-hidden
              >
                {(i + 1).toLocaleString('fa-IR')}
              </span>
              {Icon && (
                <span className="inline-flex size-11 items-center justify-center rounded-xl bg-[var(--so-purple-tint)] text-[var(--so-purple)]">
                  <Icon size={20} strokeWidth={2} aria-hidden />
                </span>
              )}
              <div>
                <h3 className="mb-2 text-base font-bold text-[var(--so-ink)]">{item.title}</h3>
                <p className="text-sm leading-relaxed text-[var(--so-ink-muted)]">{item.body}</p>
              </div>
            </div>
          )
        })}
      </div>
    </Section>
  )
}
