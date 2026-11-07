// فاز ۲۱ — ماه‌هایی که هرگز استهلاک نمی‌گیرند (OQ-2 = ب، کارت ۳۸).
//
// ماه‌های بین `start` (شامل) و بی‌نهایت که داخل یک دورهٔ بستهٔ مالی‌اند و
// استهلاک آن‌ها هرگز ثبت نمی‌شود. نتیجه مرتب و بدون تکرار است.
//
// هیچ DB، هیچ Date، هیچ نام ماهی در این ماژول. خالص محاسباتی.

/** یک ماه جلالی — فقط برای این ماژول */
export interface JalaliMonth {
  jalaliYear: number
  /** ۱–۱۲ */
  jalaliMonth: number
}

/** ماه‌های فصل q در سال jYear (فصل ۱ = فروردین–خرداد، …) */
function quarterMonths(jYear: number, q: number): JalaliMonth[] {
  const first = 3 * (q - 1) + 1 // فصل ۱ → ۱، فصل ۲ → ۴، …
  return [
    { jalaliYear: jYear, jalaliMonth: first },
    { jalaliYear: jYear, jalaliMonth: first + 1 },
    { jalaliYear: jYear, jalaliMonth: first + 2 },
  ]
}

function monthKey(m: JalaliMonth): number {
  return m.jalaliYear * 12 + m.jalaliMonth
}

/**
 * ماه‌هایی از `start` به بعد که داخل دورهٔ بسته‌اند و استهلاک نمی‌گیرند.
 *
 * @param start      اولین ماه شروع استهلاک (از API، هر دو فیلد پر)
 * @param closedQuarters   دوره‌های بستهٔ مالی (jalaliYear + quarter)
 * @returns          ماه‌های غیرقابل‌اجرا، مرتب‌شده از قدیم به جدید
 */
export function unpostableMonths(
  start: JalaliMonth,
  closedQuarters: { jalaliYear: number; quarter: number }[],
): JalaliMonth[] {
  const startKey = monthKey(start)
  const result: JalaliMonth[] = []
  const seen = new Set<number>()

  for (const { jalaliYear, quarter } of closedQuarters) {
    for (const m of quarterMonths(jalaliYear, quarter)) {
      const k = monthKey(m)
      if (k >= startKey && !seen.has(k)) {
        seen.add(k)
        result.push(m)
      }
    }
  }

  result.sort((a, b) => monthKey(a) - monthKey(b))
  return result
}
