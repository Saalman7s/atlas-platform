// افق پایین هیرو — ۱۴۰۵/۰۷/۲۲ (سعید: «پایینش یک طرح بزن که به سفید می‌ره، یهو نره … سبک اختصاصی خودمون»).
// به‌جای موج عمومی (مثل WaveDivider ی shaback)، از زبان خود هیرو آمده: مشکی با یک قوس پهن
// سفید تمام می‌شود که لبه‌ی یک «مدار» است. بالای قوس دو خط مدار طلایی کم‌رنگ است، و روی خط
// اصلی یک نقطه‌ی طلایی آرام می‌تپد. Server Component؛ رنگ‌ها از branding (سفید = کاغذ بخش بعد،
// چون --lk-paper داخل هیرو مشکی است).
import { branding } from '@/config/branding'
import styles from './hero.module.css'

export function HeroHorizon() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-24 md:h-40">
      <svg viewBox="0 0 1440 160" preserveAspectRatio="none" className="absolute inset-0 size-full">
        <path
          d="M0 70 Q720 -60 1440 70"
          fill="none"
          stroke="var(--lk-gold)"
          strokeOpacity="0.18"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M0 98 Q720 -22 1440 98"
          fill="none"
          stroke="var(--lk-gold)"
          strokeOpacity="0.5"
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
        />
        <path d="M0 160 L0 122 Q720 18 1440 122 L1440 160 Z" fill={branding.colors.paper} />
      </svg>
      {/* قله‌ی خط اصلی: y = ۰٫۲۵·۹۸ + ۰٫۵·(−۲۲) + ۰٫۲۵·۹۸ = ۳۸ از ۱۶۰ ⇒ ۷۶٫۲۵٪ از پایین */}
      <span className={`${styles.horizonDot} absolute left-1/2 bottom-[76.25%] size-2 -translate-x-1/2 translate-y-1/2 rounded-full bg-[var(--lk-gold)]`} />
    </div>
  )
}
