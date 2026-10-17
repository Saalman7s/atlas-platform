// قطعه‌های مشترک بخش‌های لندینگ — Server Component، بی‌منطق. از کلاینت import نشود: config/landing.ts را
// می‌آورد (mobile-menu.tsx دکمه‌ها را به‌صورت children از هدر سرور می‌گیرد).
import type { ReactNode } from 'react'
import Link from 'next/link'
import { showDraftMarkers, type LandingCta } from '@/config/landing'

/** عدد فارسی برای شماره‌ی مراحل و مانند آن */
export const faDigits = (n: number) => n.toLocaleString('fa-IR')

/**
 * نشان «پیش‌نویس» کنار بلوکی که هنوز متن واقعی تعاونی را ندارد (سند §۲ تصمیم ۸).
 * فقط وقتی `NODE_ENV !== 'production'` — در production هیچ‌چیز رندر نمی‌شود.
 */
export function DraftBadge({ draft, label }: { draft?: boolean; label: string }) {
  if (!draft || !showDraftMarkers) return null
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-dashed border-[var(--lk-flame-text)]/50 bg-[var(--lk-flame-tint)] px-2.5 py-0.5 align-middle text-xs font-semibold text-[var(--lk-flame-text)]"
      data-landing-draft
    >
      <span className="size-1.5 rounded-full bg-[var(--lk-flame)]" aria-hidden />
      {label}
    </span>
  )
}

/** سرتیتر بخش: برچسب کوچک + تیتر + پاراگراف اختیاری */
export function SectionHeading({
  eyebrow,
  title,
  intro,
  badge,
  center = false,
  headingId,
}: {
  headingId?: string
  eyebrow: string
  title: string
  intro?: string
  badge?: ReactNode
  center?: boolean
}) {
  return (
    <div className={center ? 'mx-auto mb-12 max-w-2xl text-center md:mb-16' : 'mb-12 max-w-2xl md:mb-16'}>
      <p className={`mb-4 flex items-center gap-3 text-sm font-bold text-[var(--lk-blue)] ${center ? 'justify-center' : ''}`}>
        <span className="h-0.5 w-6 rounded-full bg-[var(--lk-flame)]" aria-hidden />
        {eyebrow}
        {badge}
      </p>
      <h2 id={headingId} className="text-3xl font-extrabold leading-[1.3] text-[var(--lk-ink)] md:text-[2.6rem]">{title}</h2>
      {intro && <p className="mt-5 text-lg leading-relaxed text-[var(--lk-ink-muted)]">{intro}</p>}
    </div>
  )
}

/** بخش استاندارد: زمینه‌ی روشن یا روشنِ دوم، مرز ۱px، فاصله‌ی عمودی یکسان */
export function Section({
  id,
  alt = false,
  children,
  labelledBy,
}: {
  id?: string
  alt?: boolean
  children: ReactNode
  labelledBy?: string
}) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      // scroll-mt: هدر چسبان روی تیتر بخش نیفتد
      className={`scroll-mt-20 border-t border-[var(--lk-line)] py-20 md:py-28 ${alt ? 'bg-[var(--lk-paper-alt)]' : 'bg-[var(--lk-paper)]'}`}
    >
      <div className="container mx-auto max-w-6xl px-4">{children}</div>
    </section>
  )
}

const CTA_STYLES = {
  // دکمه‌ی اصلی — قرمز شعله‌ی تیره (#C2161E، کنتراست متن سفید 6.13؛ خود #ED1B24 فقط 4.39 بود)
  primary:
    'bg-[var(--lk-flame-text)] font-bold text-white shadow-[0_12px_30px_-12px_var(--lk-flame)] transition-colors hover:bg-[var(--lk-flame)]',
  // دکمه‌ی دوم روی زمینه‌ی سرمه‌ای
  onDark: 'border border-white/20 bg-white/[0.06] font-semibold text-white transition-colors hover:bg-white/[0.12]',
} as const

const CTA_SIZES = {
  sm: 'gap-2 rounded-xl px-4 py-2 text-sm',
  lg: 'gap-2.5 rounded-2xl px-7 py-3.5 text-lg',
} as const

/**
 * دکمه‌ی CTA. `cta.soon` ⇒ غیرقابل‌کلیک (span با aria-disabled، نه پیوند) با نشان «به‌زودی» —
 * چیزی که کار نمی‌کند به‌شکل دکمه‌ی فعال تبلیغ نمی‌شود (سند §۲ تصمیم ۷).
 */
export function CtaButton({
  cta,
  soonLabel,
  variant,
  size = 'lg',
  className = '',
}: {
  cta: LandingCta
  soonLabel: string
  variant: keyof typeof CTA_STYLES
  size?: keyof typeof CTA_SIZES
  className?: string
}) {
  const base = `inline-flex items-center justify-center ${CTA_SIZES[size]} ${className}`
  if (cta.soon) {
    return (
      <span
        aria-disabled="true"
        className={`${base} cursor-not-allowed border border-dashed border-white/25 font-semibold text-white/60`}
      >
        {cta.label}
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs font-bold text-[var(--lk-blue-soft)]">{soonLabel}</span>
      </span>
    )
  }
  return (
    <Link href={cta.href} className={`${base} ${CTA_STYLES[variant]}`}>
      {cta.label}
    </Link>
  )
}

const PILL_TONES = {
  // «به‌زودی» — چیزی که برای عضو هنوز بسته است
  soon: 'bg-[var(--lk-flame-tint)] text-[var(--lk-flame-text)]',
  // «در برنامه» — محور توسعه‌ای که هنوز ساخته نشده
  planned: 'border border-dashed border-[var(--lk-blue)]/35 bg-[var(--lk-paper)] text-[var(--lk-blue)]',
  // «همین وب‌سایت»
  current: 'bg-[var(--lk-blue)] text-white',
} as const

/** برچسب وضعیت کوچک کنار کارت‌ها — متن از config */
export function StatusPill({ tone, label }: { tone: keyof typeof PILL_TONES; label: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${PILL_TONES[tone]}`}>
      {label}
    </span>
  )
}

/** رنگ‌های تأکید کارت‌های شماره‌دار (هم‌خانواده‌ی پوسترهای تعاونی) — فقط از توکن‌های --lk-* */
export const ACCENT = {
  blue: {
    bar: 'bg-[var(--lk-blue)]',
    solid: 'bg-[var(--lk-blue)] text-white',
    tint: 'bg-[var(--lk-blue-tint)] text-[var(--lk-blue)]',
    text: 'text-[var(--lk-blue)]',
  },
  flame: {
    bar: 'bg-[var(--lk-flame)]',
    solid: 'bg-[var(--lk-flame-text)] text-white',
    tint: 'bg-[var(--lk-flame-tint)] text-[var(--lk-flame-text)]',
    text: 'text-[var(--lk-flame-text)]',
  },
} as const

/** شماره‌ی کارت به رقم فارسی در کاشی رنگی — «کارت‌های رنگی شماره‌دار» پوسترها در سبک تخت */
export function NumberMark({ n, accent, size = 'md' }: { n: number; accent: keyof typeof ACCENT; size?: 'sm' | 'md' }) {
  const box = size === 'sm' ? 'size-8 rounded-lg text-sm' : 'size-10 rounded-xl text-base'
  return (
    <span className={`grid shrink-0 place-items-center font-extrabold tabular-nums ${box} ${ACCENT[accent].solid}`} aria-hidden>
      {faDigits(n)}
    </span>
  )
}
