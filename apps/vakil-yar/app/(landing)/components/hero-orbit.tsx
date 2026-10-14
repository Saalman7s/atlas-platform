// مدار کارت‌های هیرو — جای ماکت «پرونده‌ها» (حالا در _archive/case-list-mockup.tsx).
// شش کارت و ترتیبشان را سعید و آقای احمدزاده ۱۴۰۵/۰۷/۲۲ تعیین کردند
// (docs/vakil-yar/features/landing-redesign.md). Server Component؛ همه‌ی حرکت در
// hero-orbit.module.css است.
import type { CSSProperties } from 'react'
import { CalendarClock, FileSignature, IdCard, LayoutDashboard, ShieldCheck, ShoppingBag } from 'lucide-react'
import { branding } from '@/config/branding'
import styles from './hero-orbit.module.css'

// x/y: جای کارت در مدار (cqw از مرکز) · sx/sy: جابه‌جایی کوچک در حالت روی‌هم ·
// burst: فاز باز شدن · shine: لحظه‌ی رد شدن نور (پراکنده، نه پشت سر هم)
const CARDS = [
  { label: 'قراردادت را بساز', icon: FileSignature, tone: 'navy', x: -2, y: -35, burst: 0, shine: 0.2 },
  { label: 'رزومه‌ات را بساز', icon: IdCard, tone: 'cream', x: 31, y: -15, burst: 0.06, shine: 1.6 },
  { label: 'نوبت‌دهی آنلاین', icon: CalendarClock, tone: 'navy', x: 29, y: 19, burst: 0.12, shine: 0.7 },
  { label: 'وکیل‌شاپ', icon: ShoppingBag, tone: 'cream', x: 2, y: 35, burst: 0.18, shine: 2.1 },
  { label: 'بیمه‌ی حرفه‌ای وکالت', icon: ShieldCheck, tone: 'navy', x: -31, y: 16, burst: 0.24, shine: 1.1 },
  { label: 'پنل‌های کاربری', icon: LayoutDashboard, tone: 'cream', x: -30, y: -19, burst: 0.3, shine: 2.5 },
] as const

export function HeroOrbit() {
  return (
    <div className={styles.stage} role="img" aria-label={`${branding.name}: ${CARDS.map((c) => c.label).join('، ')}`}>
      <div className={styles.ring}>
        {CARDS.map((c, i) => (
          <div
            key={c.label}
            className={styles.slot}
            style={
              {
                '--x': `${c.x}cqw`,
                '--y': `${c.y}cqw`,
                '--sx': `${(i - 2.5) * 0.6}cqw`,
                '--sy': `${(i - 2.5) * -0.6}cqw`,
                '--burst-delay': `${c.burst}s`,
                '--shine-delay': `${c.shine}s`,
                zIndex: i,
              } as CSSProperties
            }
          >
            <div className={`${styles.card} ${styles[c.tone]}`}>
              <span className={styles.shine} />
              <c.icon className={styles.icon} strokeWidth={1.6} aria-hidden />
              <span className={styles.label}>{c.label}</span>
            </div>
          </div>
        ))}
      </div>
      {/* وقتی کارت‌ها جمع‌اند، کارت برند روی دسته می‌نشیند (مثل کارت لوگودار الگو) و با باز شدن
          مدار به همان نام وسط تبدیل می‌شود */}
      <div className={styles.center} aria-hidden>
        <span className={styles.centerCard} />
        <span className={styles.centerText}>{branding.shortName}</span>
      </div>
    </div>
  )
}
