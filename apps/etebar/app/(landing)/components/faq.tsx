// سؤالات متداول — با <details>/<summary> بومی، نه آکاردئون کلاینت: صفر جاوااسکریپت، پاسخ‌ها در HTML
// سرور می‌مانند (قابل ایندکس؛ Radix محتوای بسته را unmount می‌کند)، کیبورد و صفحه‌خوان بی‌کد اضافه
// کار می‌کنند. بدون `name` مشترک ⇒ هر آیتم مستقل باز/بسته می‌شود و اولین آیتم بعد از hydration باز
// می‌ماند (`name` مشترک هنگام hydration باعث بسته‌شدن اولین آیتم می‌شد — کارت ۵).
// متن‌ها پیش‌نویس‌اند تا سعید بدهد (config/landing.ts → faq.draft).
import { Plus } from 'lucide-react'
import type { LandingContent } from '@/config/landing'
import { DraftBadge, Section, SectionHeading } from './primitives'

export function FaqSection({ faq, draftLabel }: { faq: LandingContent['faq']; draftLabel: string }) {
  return (
    <Section id="faq" labelledBy="faq-title">
      <div className="grid gap-10 lg:grid-cols-[2fr_3fr] lg:gap-16">
        <SectionHeading
          headingId="faq-title"
          eyebrow={faq.eyebrow}
          title={faq.title}
          intro={faq.intro}
          badge={<DraftBadge draft={faq.draft} label={draftLabel} />}
        />

        <div className="space-y-3">
          {faq.items.map((item, i) => (
            <details
              key={item.q}
              open={i === 0}
              className="group rounded-2xl border border-[var(--lk-line)] bg-[var(--lk-paper)] transition-colors open:border-[var(--lk-blue)]/30 open:bg-[var(--lk-paper-alt)]"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-5 font-bold text-[var(--lk-ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--lk-blue)] focus-visible:ring-offset-2 rounded-2xl [&::-webkit-details-marker]:hidden">
                {item.q}
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--lk-blue-tint)] text-[var(--lk-blue)] transition-transform duration-200 group-open:rotate-45 motion-reduce:transition-none">
                  <Plus className="size-4" strokeWidth={2.4} aria-hidden />
                </span>
              </summary>
              <p className="px-5 pb-5 leading-[1.9] text-[var(--lk-ink-muted)]">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </Section>
  )
}
