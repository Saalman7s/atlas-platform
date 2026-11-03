// بخش قابلیت‌ها — Server Component. کارت‌های ویژگی با آیکون رنگی. سبک ClickUp.
import type { LandingContent, Feature } from '@/config/landing'
import { ICON_MAP } from './icons'
import { SectionHeading, Section, FEATURE_COLORS } from './primitives'

function FeatureCard({ feature }: { feature: Feature }) {
  const Icon = ICON_MAP[feature.icon]
  const colors = FEATURE_COLORS[feature.color]
  return (
    <div className="group flex flex-col gap-4 rounded-2xl border border-[var(--so-line)] bg-[var(--so-paper)] p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_12px_40px_-12px_color-mix(in_srgb,var(--so-purple)_20%,transparent)]">
      {Icon && (
        <span
          className={`inline-flex size-12 items-center justify-center rounded-xl ring-4 ${colors.bg} ${colors.icon} ${colors.ring}`}
        >
          <Icon size={22} strokeWidth={2} aria-hidden />
        </span>
      )}
      <div>
        <h3 className="mb-2 text-base font-bold text-[var(--so-ink)]">{feature.title}</h3>
        <p className="text-sm leading-relaxed text-[var(--so-ink-muted)]">{feature.body}</p>
      </div>
    </div>
  )
}

export function FeaturesSection({
  features,
}: {
  features: LandingContent['features']
}) {
  return (
    <Section id="features" alt labelledBy="features-title">
      <SectionHeading
        eyebrow={features.eyebrow}
        title={features.title}
        intro={features.intro}
        center
        headingId="features-title"
      />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {features.items.map((f) => (
          <FeatureCard key={f.title} feature={f} />
        ))}
      </div>
    </Section>
  )
}
