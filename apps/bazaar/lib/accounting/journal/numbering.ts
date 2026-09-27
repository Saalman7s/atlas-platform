// فاز ۲۴ گام ۲ / کارت ۱۳ — شماره‌گذاری سند حسابداری (ت۲۸).
// spec: docs/bazaar/features/accounting-suite.md بخش ۲-۲ · docs/bazaar/tasks/phase-24/STEP-2-PACK.md (ت۲۸، کارت ۱۳)
//
// 🔴 `max(number) + 1` است، نه `count() + 1` — با حذف یک پیش‌نویس (ت۳۰ اجازهٔ حذف
// DRAFT را می‌دهد)، `count()` یک شماره را دوباره صادر می‌کند و دو سند شمارهٔ یکسان
// می‌گیرند. سرویس (کارت ۱۵) این تابع را داخل همان تراکنشی صدا می‌زند که با قفل ردیف
// شماره‌های موجود را می‌خواند.

const ONLY_DIGITS = /^\d+$/

/**
 * بزرگ‌ترین شمارهٔ عددیِ موجود را پیدا و یکی به آن اضافه می‌کند. رشته‌های غیرعددی
 * (مثلاً شمارهٔ دستی قدیمی با پیشوند حرفی) **نادیده گرفته می‌شوند**، نه اینکه خطا بدهند
 * — یک سند قدیمی با شمارهٔ غیراستاندارد نباید کل شماره‌گذاری تازه را متوقف کند.
 */
export function nextEntryNumber(existingNumbers: readonly string[]): string {
  let max = 0
  for (const raw of existingNumbers) {
    if (!ONLY_DIGITS.test(raw)) continue
    const value = Number(raw)
    if (Number.isSafeInteger(value) && value > max) {
      max = value
    }
  }
  return String(max + 1)
}
