// قطعه‌های مشترک بخش‌های لندینگ — Server Component، بی‌منطق.
import type { ReactNode } from 'react'
import Link from 'next/link'
import type { LandingCta, FeatureColor } from '@/config/landing'

/** دکمه‌ی CTA. `cta.soon` ⇒ غیرقابل‌کلیک با نشان «به‌زودی» */
export function CtaButton({
  cta,
  variant,
  size = 'lg',
  className = '',
}: {
  cta: LandingCta
  variant: 'primary' | 'onDark' | 'outline'
  size?: 'sm' | 'lg'
  className?: string
}) {
  const sizes = {
    sm: 'gap-2 rounded-xl px-4 py-2 text-sm',
    lg: 'gap-2.5 rounded-2xl px-7 py-3.5 text-base',
  }
  const variants = {
    primary: 'bg-[var(--so-purple)] font-bold text-white shadow-[0_12px_30px_-10px_color-mix(in_srgb,var(--so-purple)_60%,transparent)] transition-all hover:bg-[var(--so-purple-text)] hover:shadow-[0_16px_40px_-10px_color-mix(in_srgb,var(--so-purple)_80%,transparent)]',
    onDark: 'border border-white/20 bg-white/[0.08] font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/[0.15]',
    outline: 'border border-[var(--so-line)] font-semibold text-[var(--so-purple-text)] transition-colors hover:bg-[var(--so-purple-tint)]',
  }
  const base = `inline-flex items-center justify-center ${sizes[size]} ${className}`

  if (cta.soon) {
    return (
      <span
        aria-disabled="true"
        className={`${base} cursor-not-allowed border border-dashed border-white/20 font-semibold text-white/50`}
      >
        {cta.label}
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs font-bold text-[var(--so-violet)]">
          به‌زودی
        </span>
      </span>
    )
  }
  return (
    <Link href={cta.href} className={`${base} ${variants[variant]}`}>
      {cta.label}
    </Link>
  )
}

/** سرتیتر بخش: برچسب کوچک + تیتر + پاراگراف اختیاری */
export function SectionHeading({
  eyebrow,
  title,
  intro,
  center = false,
  headingId,
}: {
  eyebrow: string
  title: string
  intro?: string
  center?: boolean
  headingId?: string
}) {
  return (
    <div className={center ? 'mx-auto mb-12 max-w-2xl text-center md:mb-16' : 'mb-12 max-w-2xl md:mb-16'}>
      <p
        className={`mb-4 flex items-center gap-2 text-sm font-bold text-[var(--so-purple-text)] ${
          center ? 'justify-center' : ''
        }`}
      >
        <span className="inline-block h-1 w-5 rounded-full bg-[var(--so-purple)]" aria-hidden />
        {eyebrow}
      </p>
      <h2
        id={headingId}
        className="text-3xl font-extrabold leading-[1.3] text-[var(--so-ink)] md:text-[2.4rem]"
      >
        {title}
      </h2>
      {intro && (
        <p className="mt-5 text-lg leading-relaxed text-[var(--so-ink-muted)]">{intro}</p>
      )}
    </div>
  )
}

/** بخش استاندارد با فاصله‌ی یکسان */
export function Section({
  id,
  alt = false,
  children,
  labelledBy,
  className = '',
}: {
  id?: string
  alt?: boolean
  children: ReactNode
  labelledBy?: string
  className?: string
}) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={`scroll-mt-20 border-t border-[var(--so-line)] py-20 md:py-28 ${
        alt ? 'bg-[var(--so-paper-alt)]' : 'bg-[var(--so-paper)]'
      } ${className}`}
    >
      <div className="container mx-auto max-w-6xl px-4">{children}</div>
    </section>
  )
}

// رنگ‌های آیکون بر اساس FeatureColor
export const FEATURE_COLORS: Record<
  FeatureColor,
  { bg: string; icon: string; ring: string }
> = {
  purple: {
    bg: 'bg-[var(--so-purple-tint)]',
    icon: 'text-[var(--so-purple)]',
    ring: 'ring-[var(--so-purple)]/20',
  },
  pink: {
    bg: 'bg-[var(--so-pink-tint)]',
    icon: 'text-[#BE185D]',
    ring: 'ring-[#EC4899]/20',
  },
  green: {
    bg: 'bg-[var(--so-green-tint)]',
    icon: 'text-[#065F46]',
    ring: 'ring-[#10B981]/20',
  },
  blue: {
    bg: 'bg-[var(--so-blue-tint)]',
    icon: 'text-[#1D4ED8]',
    ring: 'ring-[#3B82F6]/20',
  },
  orange: {
    bg: 'bg-[var(--so-orange-tint)]',
    icon: 'text-[#92400E]',
    ring: 'ring-[#F59E0B]/20',
  },
  violet: {
    bg: 'bg-[var(--so-violet-tint)]',
    icon: 'text-[#7C3AED]',
    ring: 'ring-[#8B5CF6]/20',
  },
}
