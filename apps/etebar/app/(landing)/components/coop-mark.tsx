// نشان تعاونی روی کاشی سفید — لوگو آبی/قرمز است و روی زمینه‌ی سرمه‌ای هیرو/هدر دیده نمی‌شد.
// <img> ساده به‌جای next/image: لوگو ممکن است URL مطلق از env (ETEBAR_LANDING_LOGO) باشد و
// next.config دامنه‌ی تصویر راه دور ندارد؛ فایل کوچک است و بهینه‌سازی چیزی نمی‌خرد.
/* eslint-disable @next/next/no-img-element */
export function CoopMark({ src, alt, size = 'md' }: { src: string; alt: string; size?: 'sm' | 'md' | 'lg' }) {
  const box = { sm: 'size-9 rounded-lg p-1', md: 'size-11 rounded-xl p-1.5', lg: 'size-14 rounded-2xl p-2' }[size]
  return (
    <span className={`grid shrink-0 place-items-center bg-[var(--lk-paper)] ring-1 ring-[var(--lk-line)] ${box}`}>
      <img src={src} alt={alt} className="size-full object-contain" width={64} height={64} decoding="async" />
    </span>
  )
}
