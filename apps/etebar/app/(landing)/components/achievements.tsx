// دستاوردهای سه‌ساله‌ی هیئت‌مدیره — اطلاعیه‌ی ۳: پنج کارت شماره‌دار در چیدمان bento (۳ + ۲ در دسکتاپ).
// «سامانه اعتبار» برچسب «به‌زودی» دارد چون در همین سامانه برای عضو هنوز بسته است (سند §۲ تصمیم ۷)؛
// عدد ارزش افزوده‌ی بیمه فقط داخل کارت خودش و با قید «طبق اطلاعات اعلام‌شده» (کارت ۲). Server Component.
import { Check, MapPin } from 'lucide-react'
import type { LandingContent } from '@/config/landing'
import { NumberMark, Section, SectionHeading, StatusPill } from './primitives'
import { landingIcons } from './icons'

// lg: سه کارت اول ۲ ستون از ۶، دو کارت آخر ۳ ستون · md: دوستونه، کارت پنجم تمام‌عرض
const SPAN = ['lg:col-span-2', 'lg:col-span-2', 'lg:col-span-2', 'lg:col-span-3', 'md:col-span-2 lg:col-span-3']

export function AchievementsSection({
  achievements,
  soonLabel,
}: {
  achievements: NonNullable<LandingContent['achievements']>
  soonLabel: string
}) {
  return (
    <Section id="achievements" alt labelledBy="achievements-title">
      <SectionHeading
        headingId="achievements-title"
        eyebrow={achievements.eyebrow}
        title={achievements.title}
        intro={achievements.intro}
      />

      <ol className="grid gap-4 md:grid-cols-2 lg:grid-cols-6 lg:gap-5">
        {achievements.items.map((item, i) => {
          const Icon = landingIcons[item.icon]
          const accent = i % 2 === 0 ? 'blue' : 'flame'
          return (
            <li
              key={item.title}
              className={`flex flex-col rounded-3xl border border-[var(--lk-line)] bg-[var(--lk-paper)] p-6 md:p-7 ${SPAN[i] ?? 'lg:col-span-2'}`}
            >
              <div className="mb-5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <NumberMark n={i + 1} accent={accent} />
                  <span
                    className={`grid size-10 place-items-center rounded-xl ${
                      item.soon ? 'bg-[var(--lk-line)] text-[var(--lk-ink-muted)]' : 'bg-[var(--lk-blue-tint)] text-[var(--lk-blue)]'
                    }`}
                  >
                    <Icon className="size-5" strokeWidth={2} aria-hidden />
                  </span>
                </div>
                {item.soon ? (
                  <StatusPill tone="soon" label={soonLabel} />
                ) : item.current ? (
                  <StatusPill tone="current" label={achievements.currentLabel} />
                ) : null}
              </div>

              <h3 className="mb-2 text-lg font-extrabold leading-snug text-[var(--lk-ink)] md:text-xl">{item.title}</h3>
              <p className="mb-5 leading-relaxed text-[var(--lk-ink-muted)]">{item.body}</p>

              <ul className={`grid gap-x-5 gap-y-2.5 ${SPAN[i]?.includes('col-span-3') ? 'sm:grid-cols-2' : ''}`}>
                {item.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-2.5 text-[15px] leading-snug text-[var(--lk-ink)]">
                    <Check
                      className={`mt-0.5 size-4 shrink-0 ${item.soon ? 'text-[var(--lk-ink-muted)]' : 'text-[var(--lk-blue)]'}`}
                      strokeWidth={2.6}
                      aria-hidden
                    />
                    {b}
                  </li>
                ))}
              </ul>

              {(item.note || item.address) && (
                <div className="mt-auto pt-6">
                  {item.note && (
                    <p className="rounded-2xl bg-[var(--lk-flame-tint)] px-4 py-3 text-sm font-semibold leading-relaxed text-[var(--lk-flame-text)]">
                      {item.note}
                    </p>
                  )}
                  {item.address && (
                    <p className="flex items-start gap-2.5 rounded-2xl bg-[var(--lk-paper-alt)] px-4 py-3 text-sm leading-relaxed text-[var(--lk-ink)] ring-1 ring-[var(--lk-line)]">
                      <MapPin className="mt-0.5 size-4 shrink-0 text-[var(--lk-flame-text)]" aria-hidden />
                      <span>
                        <span className="sr-only">{item.address.label}: </span>
                        {item.address.value}
                      </span>
                    </p>
                  )}
                </div>
              )}
            </li>
          )
        })}
      </ol>

      <figure className="mx-auto mt-14 max-w-3xl text-center md:mt-16">
        <blockquote>
          <p className="mb-3 text-sm font-bold text-[var(--lk-blue)]">{achievements.closing.title}</p>
          <p className="text-xl font-bold leading-[1.8] text-[var(--lk-ink)] md:text-2xl">{achievements.closing.body}</p>
        </blockquote>
        <figcaption className="mt-5 inline-flex items-center gap-3 text-sm font-semibold text-[var(--lk-ink-muted)]">
          <span className="h-0.5 w-6 rounded-full bg-[var(--lk-flame)]" aria-hidden />
          {achievements.signature}
        </figcaption>
      </figure>
    </Section>
  )
}
