// افق پایین هیرو — ۱۴۰۵/۰۷/۲۲ (سعید: «پایینش یک طرح بزن که به سفید می‌ره، یهو نره … سبک اختصاصی خودمون»،
// و بعد: «جزئیات زیاد داره، ساده‌ترش کن، کلاً از المان‌های ساده استفاده کن»).
// فقط یک قوس پهن سفید، لبه‌ی یک «مدار»: مشکی با منحنی به سفید می‌رسد، نه با برش صاف.
// رنگ از branding (سفید = کاغذ بخش بعد، چون --lk-paper داخل هیرو مشکی است).
import { branding } from '@/config/branding'

export function HeroHorizon() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 1440 100"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-x-0 -bottom-px h-14 w-full md:h-24"
    >
      <path d="M0 100 L0 72 Q720 -28 1440 72 L1440 100 Z" fill={branding.colors.paper} />
    </svg>
  )
}
