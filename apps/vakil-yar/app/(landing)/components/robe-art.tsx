// ردای وکالت روی چوب‌لباسی — جای طرح فضایی فیگما در زمینه‌ی بخش اشتراک‌ها (سعید ۱۴۰۵/۰۷/۲۳:
// «با ردای وکالت که وکیل‌ها باهاش حس خوبی می‌گیرن جایگزین کن»). شکل‌های ساده، بی جزئیات چندلایه.
import { branding } from '@/config/branding'

const c = branding.colors

export function RobeArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 340" className={className} aria-hidden>
      {/* چوب‌لباسی */}
      <path d="M200 70 v-14 a12 12 0 1 1 12 -12" fill="none" stroke={c.accent} strokeWidth="4" strokeLinecap="round" />
      <path d="M118 112 L200 72 L282 112" fill="none" stroke={c.accent} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      {/* بدنه‌ی ردا با آستین‌های گشاد */}
      <path d="M200 84 L118 110 C78 130 52 190 30 340 L370 340 C348 190 322 130 282 110 Z" fill={c.navy} />
      {/* یقه‌ی باز و پیراهن سفید */}
      <path d="M176 92 L200 150 L224 92 Z" fill={c.paper} />
      {/* لبه‌های طلایی جلوی ردا */}
      <path d="M176 92 C168 170 164 250 162 340" fill="none" stroke={c.gold} strokeWidth="5" />
      <path d="M224 92 C232 170 236 250 238 340" fill="none" stroke={c.gold} strokeWidth="5" />
      {/* دو نوار سفید زیر یقه */}
      <rect x="191" y="128" width="8" height="46" rx="2" fill={c.paper} />
      <rect x="201" y="128" width="8" height="46" rx="2" fill={c.paper} />
      {/* چین آستین‌ها */}
      <path d="M96 190 C90 250 84 300 80 340 M304 190 C310 250 316 300 320 340" fill="none" stroke={c.paper} strokeOpacity="0.12" strokeWidth="3" />
    </svg>
  )
}
