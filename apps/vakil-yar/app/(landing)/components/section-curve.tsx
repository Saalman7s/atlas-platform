// لبه‌ی منحنی بین بخش‌ها — همان زبان «افق مدار» پایین هیرو (hero-horizon.tsx)، برای مرز بخش‌های یکی‌درمیان
// (سعید ۱۴۰۵/۰۷/۲۳: «سبک شبک که بین هیرو و سکشن زیرش اعمال کردیم، بین سکشن‌های این را هم طرح بده»).
// داخل یک بخش `relative` می‌نشیند و با رنگ بخش همسایه (سفید) قوس می‌زند: بالا رو به پایین، پایین رو به بالا.
// کم‌عمق‌تر از افق هیرو تا روی متن بخش نیفتد. فقط یک path — بی تزئین (قاعده‌ی «المان‌های ساده»).
export function SectionCurve({ edge }: { edge: 'top' | 'bottom' }) {
  const top = edge === 'top'
  return (
    <svg
      aria-hidden
      viewBox="0 0 1440 100"
      preserveAspectRatio="none"
      className={`pointer-events-none absolute inset-x-0 h-8 w-full md:h-14 ${top ? '-top-px' : '-bottom-px'}`}
    >
      <path
        d={top ? 'M0 0 L1440 0 L1440 28 Q720 128 0 28 Z' : 'M0 100 L0 72 Q720 -28 1440 72 L1440 100 Z'}
        fill="var(--lk-paper)"
      />
    </svg>
  )
}
