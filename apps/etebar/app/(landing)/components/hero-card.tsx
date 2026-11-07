// کارت‌های نمادین کنار هیرو — شکل «کارت عضویت» سامانه با جای خالی (—)، نه داده‌ی واقعی و نه عدد ساختگی.
// سه چیپ دور کارت سه مرحله‌ی واقعی جریان عضویت‌اند (config/landing.ts → hero.card.chips).
import type { LandingContent } from '@/config/landing'
import { landingIcons } from './icons'
import styles from './hero.module.css'

const CHIP_PLACEMENT = [
  // بالا-راست، کنار ردیف «عضو» در چپ، پایین-راست — در RTL «start» راست است.
  // چیپ دوم روی فضای خالی ردیف «عضو» می‌نشیند تا جعبه‌های شماره/سهام را نپوشاند؛ زیر sm آن فضا
  // برای چیپ کافی نیست، پس پنهان است (همان مرحله در بخش «مراحل عضویت» هم آمده).
  `${styles.floatSlow} -top-5 start-2 sm:-start-6`,
  `${styles.floatLate} hidden sm:flex top-[30%] -end-10 max-w-[13rem]`,
  `${styles.float} -bottom-6 start-6 sm:start-10`,
]

export function HeroCard({ card }: { card: LandingContent['hero']['card'] }) {
  return (
    <div className="relative mx-auto w-full max-w-md py-8" aria-hidden>
      {/* کارت پشتی — عمق */}
      <div className="absolute inset-x-8 top-14 bottom-2 -rotate-6 rounded-[1.75rem] bg-[var(--lk-blue)]/60 ring-1 ring-white/10" />

      <div
        className={`relative overflow-hidden rounded-[1.75rem] bg-[var(--lk-paper)] p-6 text-[var(--lk-ink)] shadow-[0_30px_60px_-25px_rgb(0_0_0/0.6)] sm:p-7 ${styles.float}`}
      >
        {/* نوار شعله‌ی بالای کارت */}
        <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-l from-[var(--lk-flame)] via-[var(--lk-flame-soft)] to-[var(--lk-blue)]" />

        <div className="mb-7 flex items-center justify-between">
          <span className="text-sm font-bold text-[var(--lk-blue)]">{card.label}</span>
          <span className="flex gap-1.5">
            <span className="size-2.5 rounded-full bg-[var(--lk-flame)]" />
            <span className="size-2.5 rounded-full bg-[var(--lk-blue)]" />
          </span>
        </div>

        <div className="mb-6 flex items-center gap-4">
          <span className="size-14 rounded-2xl bg-[var(--lk-blue-tint)]" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="text-xs text-[var(--lk-ink-muted)]">{card.memberLabel}</div>
            <div className="truncate font-bold">{card.memberValue}</div>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-[var(--lk-line)] bg-[var(--lk-paper-alt)] p-4">
            <dt className="mb-1 text-xs text-[var(--lk-ink-muted)]">{card.numberLabel}</dt>
            <dd className="text-2xl font-extrabold text-[var(--lk-blue)]">{card.numberValue}</dd>
          </div>
          <div className="rounded-2xl border border-[var(--lk-line)] bg-[var(--lk-paper-alt)] p-4">
            <dt className="mb-1 text-xs text-[var(--lk-ink-muted)]">{card.sharesLabel}</dt>
            <dd className="text-2xl font-extrabold text-[var(--lk-flame-text)]">{card.sharesValue}</dd>
          </div>
        </dl>

        {/* خطوط متن نمادین */}
        <div className="mt-6 space-y-2.5">
          <div className="h-2 w-full rounded-full bg-[var(--lk-line)]" />
          <div className="h-2 w-3/4 rounded-full bg-[var(--lk-line)]" />
        </div>
      </div>

      {card.chips.map((chip, i) => {
        const Icon = landingIcons[chip.icon]
        return (
          <div
            key={chip.label}
            className={`absolute max-w-[15rem] items-center gap-2.5 rounded-2xl bg-[var(--lk-paper)] px-3.5 py-2.5 text-sm font-semibold text-[var(--lk-ink)] shadow-[0_16px_34px_-14px_rgb(0_0_0/0.55)] ring-1 ring-[var(--lk-line)] ${i === 1 ? '' : 'flex'} ${CHIP_PLACEMENT[i % CHIP_PLACEMENT.length]}`}
          >
            <span
              className={`grid size-8 shrink-0 place-items-center rounded-xl ${i === 1 ? 'bg-[var(--lk-flame-tint)] text-[var(--lk-flame-text)]' : 'bg-[var(--lk-blue-tint)] text-[var(--lk-blue)]'}`}
            >
              <Icon className="size-4" strokeWidth={2.2} />
            </span>
            <span className="leading-snug">{chip.label}</span>
          </div>
        )
      })}
    </div>
  )
}
