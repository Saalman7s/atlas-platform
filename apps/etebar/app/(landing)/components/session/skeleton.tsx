'use client'

// اسکلت‌های جایگاه نشست — فقط برای status==='pending' (کوکی هست، fetch هنوز برنگشته). کلاس‌های
// ارتفاع عیناً هم‌ارز دکمه‌ها/متن‌های واقعی (CTA_SIZES ی button.tsx + تایپوگرافی hero-session.tsx)،
// عرض صریح، animate-pulse، aria-hidden — بی‌متن، بی‌داده‌ی شخصی (PACK.md §۴ «hydration»/کارت ۰۴ `must`).

/** اسکلت هدر — دو دکمه‌ی sm کنار هم (CTA_SIZES.sm ⇒ h-9 = ۲.۲۵rem). عدد را کارت ۰۷ با مرورگر می‌سنجد. */
export function HeaderSkeleton() {
  return (
    <span className="flex items-center gap-2.5" aria-hidden>
      <span className="h-9 w-16 animate-pulse rounded-xl bg-white/10" />
      <span className="h-9 w-24 animate-pulse rounded-xl bg-white/10" />
    </span>
  )
}

/**
 * اسکلت هیرو — بلندترین حالت جدول کارت ۰۴ (نام + یک خط + دو دکمه)، محاسبه از همان کلاس‌هایی که
 * hero-session.tsx برای حالت واقعی به‌کار می‌برد:
 *   خط نام   — h-7 (۲۸px) هم‌ارز `text-xl` (leading پیش‌فرض Tailwind برای xl = ۱.۷۵rem = ۲۸px)
 *   گپ ستونی — gap-4 = ۱۶px
 *   خط وضعیت — h-6 (۲۴px) هم‌ارز `text-base` (leading پیش‌فرض = ۱.۵rem = ۲۴px)
 *   گپ ستونی — ۱۶px
 *   ردیف دکمه‌ها — h-14 (۵۶px) هم‌ارز CTA_SIZES.lg (`py-3.5` = ۲۸px padding + `text-lg` leading ۲۸px)
 * جمع: ۲۸+۱۶+۲۴+۱۶+۵۶ = ۱۴۰px — همین عدد در `min-h-[140px]` ی اسلات هیرو (hero-session.tsx) تکرار
 * شده. سنجش واقعی (اختلاف ≤۲px قبل/بعد) کار کارت ۰۷ است؛ این کارت فقط مرجع محاسبه را می‌گذارد.
 */
export function HeroSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-hidden>
      <span className="h-7 w-40 animate-pulse rounded-lg bg-white/10" />
      <span className="h-6 w-64 animate-pulse rounded-lg bg-white/10" />
      <span className="flex flex-wrap items-center gap-3.5">
        <span className="h-14 w-32 animate-pulse rounded-2xl bg-white/10" />
        <span className="h-14 w-40 animate-pulse rounded-2xl bg-white/10" />
      </span>
    </div>
  )
}
