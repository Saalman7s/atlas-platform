// بخش «نامزدهای تأییدشده‌ی انتخابات» — ETB-M21 card 1
// پس از انتخابات ۱۴۰۵/۰۸/۱۹ حذف شود: این فایل را پاک کن و import را از page.tsx بردار.
// Server Component — بدون dangerouslySetInnerHTML؛ همه‌ی متن‌ها از ثابت election-candidates.ts.
import { electionCandidates } from '@/lib/landing/election-candidates'
import { SectionHeading, faDigits } from './primitives'

function CandidateItem({ n, name }: { n: number; name: string }) {
  return (
    <li className="flex items-center gap-3 rounded-xl border border-[var(--lk-line)] bg-[var(--lk-paper)] px-4 py-3 text-[var(--lk-ink)]">
      <span
        className="grid size-8 shrink-0 place-items-center rounded-lg bg-[var(--lk-blue)] text-sm font-extrabold tabular-nums text-white"
        aria-hidden
      >
        {faDigits(n)}
      </span>
      <span className="font-semibold leading-snug">{name}</span>
    </li>
  )
}

export function ElectionCandidatesSection() {
  const { title, intro, board, inspector } = electionCandidates
  return (
    // Section از primitives را مستقیم استفاده نمی‌کنیم چون data-testid را نمی‌پذیرد
    <section
      id="election-candidates"
      aria-labelledby="election-candidates-title"
      data-testid="election-candidates"
      className="scroll-mt-20 border-t border-[var(--lk-line)] bg-[var(--lk-paper)] py-20 md:py-28"
    >
      <div className="container mx-auto max-w-6xl px-4">
        <SectionHeading
          headingId="election-candidates-title"
          eyebrow="انتخابات ۱۴۰۵"
          title={title}
          intro={intro}
        />

      {/* موبایل: یک ستون؛ دسکتاپ: هیئت‌مدیره در دو ستون (کارت بزرگ) + بازرسی کنارش (کارت باریک) */}
      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        {/* کارت هیئت‌مدیره */}
        <div className="rounded-2xl border border-[var(--lk-line)] bg-[var(--lk-paper-alt)] p-6 md:p-7">
          <h3 className="mb-5 flex items-center gap-3 text-base font-extrabold text-[var(--lk-ink)]">
            <span className="h-0.5 w-6 rounded-full bg-[var(--lk-blue)]" aria-hidden />
            {board.label}
          </h3>
          <ol className="grid gap-2.5 sm:grid-cols-2">
            {board.items.map((name, i) => (
              <CandidateItem key={name} n={i + 1} name={name} />
            ))}
          </ol>
        </div>

        {/* کارت بازرسی */}
        <div className="rounded-2xl border border-[var(--lk-line)] bg-[var(--lk-paper-alt)] p-6 md:p-7">
          <h3 className="mb-5 flex items-center gap-3 text-base font-extrabold text-[var(--lk-ink)]">
            <span className="h-0.5 w-6 rounded-full bg-[var(--lk-flame)]" aria-hidden />
            {inspector.label}
          </h3>
          <ol className="flex flex-col gap-2.5">
            {inspector.items.map((name, i) => (
              <CandidateItem key={name} n={i + 1} name={name} />
            ))}
          </ol>
        </div>
      </div>
      </div>
    </section>
  )
}
