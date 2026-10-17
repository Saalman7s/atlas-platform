// بایگانی‌شده ۱۴۰۵/۰۷/۲۵ (کارت ۲ لندینگ، ETB-M1): بخش آمار داده‌ی منتشرشدنی ندارد — تعداد اعضا منتشر
// نمی‌شود و تنها عدد اطلاعیه‌ها (۹۰۰ میلیون تومان ارزش افزوده‌ی بیمه) با قید منبع داخل کارت بیمه‌ی
// «دستاوردها» آمده. برای برگرداندن: `stats` را به LandingContent برگردان و همین تایپ محلی را حذف کن.
// آمار تعاونی — عدد ساختگی ممنوع؛ تا عدد رسمی برسد «—» (سند §۳ ردیف ۴). Server Component.
import { DraftBadge } from '../primitives'

export interface ArchivedStatsContent {
  draft?: boolean
  title: string
  items: { label: string; value: string; hint?: string }[]
}

export function StatsSection({ stats, draftLabel }: { stats: ArchivedStatsContent; draftLabel: string }) {
  return (
    <section aria-labelledby="stats-title" className="border-t border-[var(--lk-line)] bg-[var(--lk-paper-alt)] py-14 md:py-16">
      <div className="container mx-auto max-w-6xl px-4">
        <h2 id="stats-title" className="mb-8 flex items-center gap-3 text-sm font-bold text-[var(--lk-blue)]">
          <span className="h-0.5 w-6 rounded-full bg-[var(--lk-flame)]" aria-hidden />
          {stats.title}
          <DraftBadge draft={stats.draft} label={draftLabel} />
        </h2>
        {/* شبکه‌ی خانه‌خانه با خط ۱px: gap-px روی زمینه‌ی line */}
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-[var(--lk-line)] bg-[var(--lk-line)] lg:grid-cols-4">
          {stats.items.map((item) => (
            <div key={item.label} className="flex flex-col-reverse gap-2 bg-[var(--lk-paper)] px-6 py-7 md:px-8 md:py-9">
              <dt className="text-sm text-[var(--lk-ink-muted)] md:text-base">{item.label}</dt>
              <dd className="text-3xl font-extrabold text-[var(--lk-ink)] md:text-4xl">{item.value}</dd>
              {item.hint && <dd className="order-first text-xs text-[var(--lk-ink-muted)]">{item.hint}</dd>}
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
