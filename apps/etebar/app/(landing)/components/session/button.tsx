'use client'

// کپی ظاهر دکمه از primitives.tsx:80-91 (CTA_STYLES/CTA_SIZES) — CtaButton ی اصلی از کلاینت
// ایمپورت نمی‌شود چون فایلش `@/config/landing` را می‌آورد (PACK.md §۴ «متن در باندل کلاینت»).
// این یک prop-less CTA ثابت است (بی `soon`): همه‌ی دکمه‌های جایگاه نشست همیشه قابل‌کلیک‌اند —
// گیت‌ها در endpoint اجرا شده‌اند، لندینگ فقط ناوبری است.
import Link from 'next/link'

const CTA_STYLES = {
  primary:
    'bg-[var(--lk-flame-text)] font-bold text-white shadow-[0_12px_30px_-12px_var(--lk-flame)] transition-colors hover:bg-[var(--lk-flame)]',
  onDark: 'border border-white/20 bg-white/[0.06] font-semibold text-white transition-colors hover:bg-white/[0.12]',
} as const

const CTA_SIZES = {
  sm: 'gap-2 rounded-xl px-4 py-2 text-sm',
  lg: 'gap-2.5 rounded-2xl px-7 py-3.5 text-lg',
} as const

export type SessionCtaVariant = keyof typeof CTA_STYLES
export type SessionCtaSize = keyof typeof CTA_SIZES

export function SessionCtaLink({
  href,
  label,
  variant,
  size,
  className = '',
}: {
  href: string
  label: string
  variant: SessionCtaVariant
  size: SessionCtaSize
  className?: string
}) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center justify-center ${CTA_SIZES[size]} ${CTA_STYLES[variant]} ${className}`}
    >
      {label}
    </Link>
  )
}

/**
 * دکمهٔ «به‌زودی» — غیرقابل‌کلیک: `<span aria-disabled>` نه `<a>`، با نشان «به‌زودی». همان ظاهر
 * شاخهٔ `cta.soon` ی `CtaButton` در primitives.tsx (کپی، چون آن فایل `@/config/landing` را می‌آورد).
 */
export function SessionCtaSoon({ label, soonLabel, size }: { label: string; soonLabel: string; size: SessionCtaSize }) {
  return (
    <span
      aria-disabled="true"
      className={`inline-flex cursor-not-allowed items-center justify-center border border-dashed border-white/25 font-semibold text-white/60 ${CTA_SIZES[size]}`}
    >
      {label}
      <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs font-bold text-[var(--lk-blue-soft)]">{soonLabel}</span>
    </span>
  )
}
