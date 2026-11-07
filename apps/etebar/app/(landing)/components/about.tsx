// درباره‌ی تعاونی / روایت خدمات — اطلاعیه‌ی ۲ هیئت‌مدیره: معرفی، چهار خدمت شماره‌دار (با نقل‌قول و
// برچسب‌های اقلام) و «پیام اصلی ما». برای استقرار تعاونی دیگر فقط سرتیتر پیش‌نویس می‌آید (items خالی).
// Server Component.
import { Quote } from 'lucide-react'
import type { LandingContent } from '@/config/landing'
import { DraftBadge, NumberMark, Section, SectionHeading } from './primitives'
import { landingIcons } from './icons'

export function AboutSection({ about, draftLabel }: { about: LandingContent['about']; draftLabel: string }) {
  return (
    <Section id="about" labelledBy="about-title">
      <SectionHeading
        headingId="about-title"
        eyebrow={about.eyebrow}
        title={about.title}
        intro={about.intro}
        badge={<DraftBadge draft={about.draft} label={draftLabel} />}
      />

      {about.items.length > 0 && (
        <ol className="grid gap-4 md:grid-cols-2 lg:gap-5">
          {about.items.map((item, i) => {
            const Icon = landingIcons[item.icon]
            const accent = i % 2 === 0 ? 'blue' : 'flame'
            return (
              <li key={item.title} className="flex flex-col rounded-3xl border border-[var(--lk-line)] bg-[var(--lk-paper)] p-6 md:p-8">
                <div className="mb-5 flex items-center justify-between gap-4">
                  <NumberMark n={i + 1} accent={accent} />
                  <Icon className="size-6 text-[var(--lk-ink-muted)]/70" strokeWidth={1.8} aria-hidden />
                </div>
                <h3 className="mb-2.5 text-xl font-extrabold leading-snug text-[var(--lk-ink)]">{item.title}</h3>
                <p className="leading-[1.9] text-[var(--lk-ink-muted)]">{item.body}</p>
                {item.quote && (
                  <blockquote className="mt-5 border-s-2 border-[var(--lk-flame)] ps-4 font-semibold leading-relaxed text-[var(--lk-ink)]">
                    «{item.quote}»
                  </blockquote>
                )}
                {item.tags && item.tags.length > 0 && (
                  <ul className="mt-5 flex flex-wrap gap-2">
                    {item.tags.map((tag) => (
                      <li key={tag} className="rounded-full bg-[var(--lk-paper-alt)] px-3 py-1.5 text-sm text-[var(--lk-ink)] ring-1 ring-[var(--lk-line)]">
                        {tag}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            )
          })}
        </ol>
      )}

      {about.message && (
        <figure className="mt-5 flex flex-col gap-5 rounded-3xl bg-[var(--lk-blue-tint)] p-7 md:flex-row md:gap-7 md:p-10 lg:mt-6">
          <Quote className="size-9 shrink-0 -scale-x-100 text-[var(--lk-flame)]" strokeWidth={2} aria-hidden />
          <div>
            <blockquote className="text-xl font-extrabold leading-[1.6] text-[var(--lk-ink)] md:text-2xl">{about.message.title}</blockquote>
            <p className="mt-3 text-lg leading-relaxed text-[var(--lk-ink-muted)]">{about.message.body}</p>
            <figcaption className="mt-5 flex items-center gap-3 text-sm font-bold text-[var(--lk-blue)]">
              <span className="h-0.5 w-6 rounded-full bg-[var(--lk-flame)]" aria-hidden />
              {about.message.footnote}
            </figcaption>
          </div>
        </figure>
      )}
    </Section>
  )
}
