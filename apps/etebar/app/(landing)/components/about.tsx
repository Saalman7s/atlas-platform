// درباره‌ی تعاونی — همه پیش‌نویس تا متن تعاونی برسد (سند §۳ ردیف ۳). Server Component.
import type { LandingContent } from '@/config/landing'
import { DraftBadge, Section, SectionHeading } from './primitives'

export function AboutSection({ about, draftLabel }: { about: LandingContent['about']; draftLabel: string }) {
  return (
    <Section id="about" labelledBy="about-title">
      <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr] lg:gap-16">
        <div>
          <SectionHeading
            headingId="about-title"
            eyebrow={about.eyebrow}
            title={about.title}
            badge={<DraftBadge draft={about.draft} label={draftLabel} />}
          />
          <div className="-mt-6 space-y-5 text-lg leading-[1.95] text-[var(--lk-ink-muted)] md:-mt-10">
            {about.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </div>

        <dl className="self-end overflow-hidden rounded-3xl border border-[var(--lk-line)]">
          {about.facts.map((fact) => (
            <div key={fact.label} className="flex items-center justify-between gap-4 border-b border-[var(--lk-line)] px-6 py-5 last:border-b-0">
              <dt className="text-[var(--lk-ink-muted)]">{fact.label}</dt>
              <dd className="font-bold text-[var(--lk-ink)]">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Section>
  )
}
