// فراخوان پایانی — تنها پنل پررنگ پایین صفحه: سرمه‌ای لوگو با هاله‌ی شعله. Server Component.
import type { LandingContent } from '@/config/landing'
import { CtaButton, DraftBadge } from './primitives'

export function CtaSection({
  cta,
  draftLabel,
  soonLabel,
}: {
  cta: LandingContent['cta']
  draftLabel: string
  soonLabel: string
}) {
  return (
    <section aria-labelledby="cta-title" className="bg-[var(--lk-paper)] px-3 pb-16 pt-4 md:px-5 md:pb-24">
      <div className="mx-auto max-w-[88rem]">
        <div
          className="relative overflow-hidden rounded-[2rem] px-6 py-16 text-center text-white md:px-16 md:py-24"
          style={{
            background:
              'radial-gradient(ellipse 65% 85% at 50% 125%, color-mix(in srgb, var(--lk-flame) 50%, transparent), transparent 70%), radial-gradient(ellipse 50% 60% at 90% -15%, color-mix(in srgb, var(--lk-blue) 85%, transparent), transparent 70%), var(--lk-blue-deep)',
          }}
        >
          <div className="mb-5 flex justify-center">
            <DraftBadge draft={cta.draft} label={draftLabel} />
          </div>
          <h2 id="cta-title" className="mx-auto mb-5 max-w-3xl text-3xl font-extrabold leading-[1.3] md:text-5xl">
            {cta.title}
          </h2>
          <p className="mx-auto mb-10 max-w-xl text-lg leading-relaxed text-white/75">{cta.body}</p>
          <div className="flex flex-wrap items-center justify-center gap-3.5">
            <CtaButton cta={cta.primary} soonLabel={soonLabel} variant="primary" />
            <CtaButton cta={cta.secondary} soonLabel={soonLabel} variant="onDark" />
          </div>
        </div>
      </div>
    </section>
  )
}
