// شرایط خرید سهام — چهار کارت عددی شماره‌دار (اطلاعیه‌ی ۱ هیئت‌مدیره) + یادداشت «فقط از طریق همین
// وب‌سایت» و CTA خرید. نخستین بخش بعد از هیرو: بیشتر بازدیدکننده‌ها از اطلاعیه‌ی خرید سهام می‌آیند.
// اعداد عیناً از config/landing.ts (gasShares)؛ بخش فقط وقتی تعاونی شرایط را رسماً اعلام کرده رندر
// می‌شود (shares !== null). Server Component.
import { ExternalLink, ShieldCheck } from 'lucide-react'
import type { LandingContent } from '@/config/landing'
import { ACCENT, CtaButton, NumberMark, Section, SectionHeading } from './primitives'

export function SharesSection({
  shares,
  soonLabel,
}: {
  shares: NonNullable<LandingContent['shares']>
  soonLabel: string
}) {
  return (
    <Section id="shares" labelledBy="shares-title">
      <SectionHeading headingId="shares-title" eyebrow={shares.eyebrow} title={shares.title} intro={shares.intro} />

      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
        {shares.items.map((term, i) => {
          const accent = ACCENT[term.accent]
          const featured = term.accent === 'flame'
          return (
            <div
              key={term.label}
              className={`relative flex flex-col overflow-hidden rounded-3xl border p-6 md:p-7 ${
                featured ? 'border-[var(--lk-flame)]/25 bg-[var(--lk-flame-tint)]' : 'border-[var(--lk-line)] bg-[var(--lk-paper)]'
              }`}
            >
              <span className={`absolute inset-x-0 top-0 h-1.5 ${accent.bar}`} aria-hidden />
              <dt className="mb-6 flex items-center gap-3 font-bold leading-snug text-[var(--lk-ink)]">
                <NumberMark n={i + 1} accent={term.accent} size="sm" />
                {term.label}
              </dt>
              <dd className="flex items-baseline gap-2">
                <span className={`text-5xl font-black leading-none tracking-tight ${accent.text}`}>{term.value}</span>
                <span className="text-lg font-bold text-[var(--lk-ink)]">{term.unit}</span>
              </dd>
              {term.hint && (
                <dd className={`mt-4 leading-relaxed text-[var(--lk-ink-muted)] ${featured ? 'text-[15px]' : 'text-sm'}`}>{term.hint}</dd>
              )}
            </div>
          )
        })}
      </dl>

      <div className="mt-5 flex flex-col gap-6 rounded-3xl border border-[var(--lk-blue)]/15 bg-[var(--lk-blue-tint)] p-6 md:flex-row md:items-center md:justify-between md:p-7 lg:mt-6">
        <div className="flex items-start gap-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[var(--lk-blue)] text-white">
            <ShieldCheck className="size-5" strokeWidth={2.2} aria-hidden />
          </span>
          <div>
            <p className="font-extrabold leading-snug text-[var(--lk-ink)] md:text-lg">{shares.note.title}</p>
            <p className="mt-1.5 text-[15px] leading-relaxed text-[var(--lk-ink-muted)]">
              {shares.note.body}
              {shares.channel && (
                <>
                  {' '}
                  <a
                    href={shares.channel.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[var(--lk-blue)] underline-offset-4 hover:underline"
                  >
                    {shares.channel.label}
                    <ExternalLink className="size-3.5" aria-hidden />
                  </a>
                </>
              )}
            </p>
          </div>
        </div>
        <CtaButton cta={shares.cta} soonLabel={soonLabel} variant="primary" className="shrink-0 self-start md:self-auto" />
      </div>
    </Section>
  )
}
