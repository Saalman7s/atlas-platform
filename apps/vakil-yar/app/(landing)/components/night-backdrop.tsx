// زمینه‌ی مشترک بخش‌های مشکی به سبک فیگمای «FAQ Section Design — Dark Mode» (سعید ۱۴۰۵/۰۷/۲۳: «بازطراحی کل اپ
// سبک این، مخصوصاً هیرو»): شبکه‌ی خطوط محو با ماسک شعاعی، هاله‌ی سرمه‌ای، باریکه‌ی نور فیروزه‌ای از بالا و چند نقطه‌ی طلایی.
// فقط لایه‌ی تزئینی است؛ بخش خودش `NIGHT_TOKENS` و `relative overflow-hidden` می‌گیرد.
import { branding } from '@/config/branding'

const c = branding.colors
export const mix = (color: string, pct: number) => `color-mix(in srgb, ${color} ${pct}%, transparent)`

type Spark = { top: string; right: string; size: number }

export function NightBackdrop({ glowAt = '80% 100%', sparks = [] }: { glowAt?: string; sparks?: Spark[] }) {
  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: `linear-gradient(${mix(c.paper, 8)} 1px, transparent 1px), linear-gradient(90deg, ${mix(c.paper, 8)} 1px, transparent 1px)`,
          backgroundSize: '72px 72px',
          maskImage: 'radial-gradient(70% 70% at 50% 40%, black, transparent)',
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: `radial-gradient(45% 60% at ${glowAt}, ${mix(c.navyElevated, 95)}, transparent)` }}
      />
      {sparks.map((p, i) => (
        <span
          key={i}
          aria-hidden
          className="pointer-events-none absolute rounded-full"
          style={{ top: p.top, right: p.right, width: p.size, height: p.size, background: c.gold, boxShadow: `0 0 ${p.size * 3}px ${mix(c.gold, 80)}` }}
        />
      ))}
    </>
  )
}

/** باریکه‌ی نور عمودی که به یک خط درخشان افقی می‌رسد؛ والد باید `relative` باشد. */
export function LightBeam({ height = 'h-48' }: { height?: string }) {
  return (
    <>
      <div
        aria-hidden
        className={`pointer-events-none absolute bottom-full left-1/2 w-40 -translate-x-1/2 blur-lg ${height}`}
        style={{ background: `radial-gradient(18% 100% at 50% 100%, ${mix(c.teal, 90)}, transparent)` }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-0 h-px w-3/4 -translate-x-1/2"
        style={{ background: `linear-gradient(90deg, transparent, ${c.teal}, transparent)`, boxShadow: `0 0 18px 2px ${mix(c.teal, 70)}` }}
      />
    </>
  )
}
