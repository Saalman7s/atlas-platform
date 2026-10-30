'use client'

// جزیره‌ی نشست هدر — دو نمونه در header.tsx (گروه دسکتاپ + children ی MobileMenu، هر دو همین
// کامپوننت را صدا می‌زنند). render-prop از Server Component قابل انتقال نیست ⇒ همین wrapper دلیل
// وجودش است؛ رشته‌ها prop می‌آیند، `@/config/landing` این‌جا ایمپورت نمی‌شود (نه حتی type-only —
// PACK.md §۴ «متن در باندل کلاینت»: آن فایل مقدار (نه فقط تایپ) را هم با خودش می‌آورد).
import type { ReactNode } from 'react'
import { SessionArea } from '@atlas/auth/session/client'
import type { LandingShareState } from '@/app/api/session/landing/route'
import { SessionCtaLink } from './button'
import { HeaderSkeleton } from './skeleton'
import styles from './slots.module.css'

/** زیرمجموعه‌ی `LandingContent['session']` که هدر لازم دارد — هدر هیچ خط متنی/گزارش ندارد
 * (جدول کارت ۰۴: ردیف‌های هدر فقط greeting + حداکثر دو دکمه). */
export interface HeaderSessionLabels {
  greeting: string
  panelCta: { label: string; href: string }
  purchaseCta: { label: string; href: string }
}

function HeaderButtons({ labels, data }: { labels: HeaderSessionLabels; data: LandingShareState }) {
  return (
    <>
      {/* «خرید سهام» فقط وقتی دوره باز است — حتی خرید در انتظار تأیید (PACK.md §۱۰ بند ۱: فقط
          خطِ متنی هیرو برای این زیرحالت عوض می‌شود، نه دکمه؛ هدر خط متنی ندارد پس این تمایز اینجا
          بی‌اثر است). */}
      {data.purchaseOpen && (
        <SessionCtaLink href={labels.purchaseCta.href} label={labels.purchaseCta.label} variant="onDark" size="sm" />
      )}
      <SessionCtaLink href={labels.panelCta.href} label={labels.panelCta.label} variant="primary" size="sm" />
    </>
  )
}

export function HeaderSession({ guest, labels }: { guest: ReactNode; labels: HeaderSessionLabels }) {
  return (
    <SessionArea<LandingShareState>
      endpoint="/api/session/landing"
      guest={guest}
      guestClassName={`${styles.guestRow} items-center gap-2.5`}
      pending={<HeaderSkeleton />}
      sessionClassName={`${styles.sessionRow} items-center gap-2.5`}
    >
      {({ displayName, data }) => (
        <>
          <span className="min-w-0 truncate text-sm font-semibold text-white/90">
            {labels.greeting.replace('{name}', displayName)}
          </span>
          <HeaderButtons data={data} labels={labels} />
        </>
      )}
    </SessionArea>
  )
}
