// سه نشان اعتماد زیر دکمه‌های هیرو — برداشته شد ۱۴۰۵/۰۷/۲۲ (سعید: «سرور داخل ایران، تقویم شمسی،
// چندمستأجری امن را بردار»). docs/vakil-yar/features/landing-redesign.md، جدول «بخش‌های کنارگذاشته».
import { Check } from 'lucide-react'

const TRUST_CHIPS = ['سرور داخل ایران', 'تقویم شمسی', 'چندمستأجری امن']

// کاشی‌ها یکی‌درمیان سرمه‌ای و کرم، مثل کارت‌های مدار
const TILE_TONES = [
  'bg-[var(--lk-navy)] text-[var(--lk-gold)] ring-1 ring-inset ring-[var(--lk-edge,transparent)]',
  'bg-[var(--lk-cream)] text-[var(--lk-navy)]',
]

const ENTER = 'animate-in fade-in slide-in-from-bottom-3 duration-700 ease-out fill-mode-both motion-reduce:animate-none'

export function HeroTrustChips() {
  return (
    <ul className="flex flex-wrap items-center gap-x-5 gap-y-2">
      {TRUST_CHIPS.map((chip, i) => (
        <li
          key={chip}
          className={`${ENTER} flex items-center gap-2 text-sm font-medium text-[var(--lk-ink)]`}
          style={{ animationDelay: `${450 + i * 120}ms` }}
        >
          <span className={`grid size-6 place-items-center rounded-lg ${TILE_TONES[i % 2]}`}>
            <Check className="size-3.5" strokeWidth={2.4} aria-hidden />
          </span>
          {chip}
        </li>
      ))}
    </ul>
)
}
