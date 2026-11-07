// مشارکت همه‌ی همکاران + شفافیت — اطلاعیه‌ی ۱ و پوسترهای ۲ و ۴، دو پنل کنار هم (هر دو اصل‌اند، نه
// امکان). سطح «رصد لحظه‌ای» شفافیت «در برنامه» است: پرتال شفافیت هنوز ساخته نشده (محور ۶ برنامه).
// Server Component.
import { Eye, Scale, Users } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import type { LandingContent } from '@/config/landing'
import { NumberMark, StatusPill } from './primitives'

function Panel({
  id,
  icon: Icon,
  eyebrow,
  title,
  body,
  children,
}: {
  id: string
  icon: LucideIcon
  eyebrow: string
  title: string
  body: string
  children: ReactNode
}) {
  return (
    <article aria-labelledby={id} className="flex flex-col rounded-3xl border border-[var(--lk-line)] bg-[var(--lk-paper)] p-7 md:p-10">
      <p className="mb-4 flex items-center gap-3 text-sm font-bold text-[var(--lk-blue)]">
        <span className="grid size-9 place-items-center rounded-xl bg-[var(--lk-blue-tint)]">
          <Icon className="size-[18px]" strokeWidth={2.2} aria-hidden />
        </span>
        {eyebrow}
      </p>
      <h2 id={id} className="mb-4 text-2xl font-extrabold leading-[1.4] text-[var(--lk-ink)] md:text-[1.75rem]">
        {title}
      </h2>
      <p className="mb-8 text-lg leading-[1.9] text-[var(--lk-ink-muted)]">{body}</p>
      {children}
    </article>
  )
}

export function PrinciplesSection({ principles }: { principles: NonNullable<LandingContent['principles']> }) {
  const { participation, transparency } = principles
  return (
    <section id="principles" aria-label={`${participation.eyebrow} · ${transparency.eyebrow}`} className="scroll-mt-20 border-t border-[var(--lk-line)] bg-[var(--lk-paper-alt)] py-20 md:py-28">
      <div className="container mx-auto grid max-w-6xl gap-5 px-4 lg:grid-cols-2 lg:gap-6">
        <Panel id="participation-title" icon={Users} eyebrow={participation.eyebrow} title={participation.title} body={participation.body}>
          <ul className="mb-8 grid grid-cols-2 gap-2.5">
            {participation.groups.map((g) => (
              <li
                key={g}
                className="flex items-center gap-2.5 rounded-2xl bg-[var(--lk-paper-alt)] px-4 py-3 font-semibold leading-snug text-[var(--lk-ink)] ring-1 ring-[var(--lk-line)]"
              >
                <span className="size-2 shrink-0 rounded-full bg-[var(--lk-flame)]" aria-hidden />
                {g}
              </li>
            ))}
          </ul>
          <blockquote className="mt-auto flex items-start gap-3 rounded-2xl bg-[var(--lk-blue-tint)] p-5 font-semibold leading-relaxed text-[var(--lk-ink)]">
            <Scale className="mt-0.5 size-5 shrink-0 text-[var(--lk-blue)]" aria-hidden />
            {participation.quote}
          </blockquote>
        </Panel>

        <Panel id="transparency-title" icon={Eye} eyebrow={transparency.eyebrow} title={transparency.title} body={transparency.body}>
          <ol className="mt-auto space-y-3">
            {transparency.levels.map((level, i) => (
              <li key={level.title} className="flex gap-4 rounded-2xl border border-[var(--lk-line)] p-5">
                <NumberMark n={i + 1} accent={i === 0 ? 'blue' : 'flame'} size="sm" />
                <div className="min-w-0">
                  <h3 className="mb-1 flex flex-wrap items-center gap-2 font-extrabold text-[var(--lk-ink)]">
                    {level.title}
                    {level.planned && <StatusPill tone="planned" label={principles.plannedLabel} />}
                  </h3>
                  <p className="leading-relaxed text-[var(--lk-ink-muted)]">{level.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </Panel>
      </div>
    </section>
  )
}
