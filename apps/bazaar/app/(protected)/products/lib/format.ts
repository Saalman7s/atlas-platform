// کارت ۰۳ ریال — منطق این فایل به lib/money/display.ts منتقل شد. این دو تابع فقط
// wrapperِ سازگاری قدیمی‌اند، همیشه بسته به نمایش **ریال** (نه خواننده‌ی تنظیمات) —
// چون داده‌ی ذخیره‌شده از کارت ۰۲ به بعد واقعاً ریال است، این پیش‌فرض درست است؛ اگر
// صفحه‌ای باید از تنظیم «نمایش تومان» پیروی کند باید به useMoney() کوچ کند.
// ۳۰۷ محل مصرف این دو تابع را کارت‌های ۰۵–۱۱ یکی‌یکی به useMoney() می‌برند —
// این فایل عمداً دست‌نخورده باقی مانده تا جاروب موج ۶ بدون شکستن از قبل اجرا شود.
import { formatMoney, parseMoneyInput, RIAL_LABEL, type MoneyDisplay } from '@/lib/money/display'

const RIAL_DISPLAY: MoneyDisplay = { unit: 'RIAL', unitLabel: RIAL_LABEL }

/** @deprecated کوچ به useMoney()/formatMoney از @/lib/money/display — کارت‌های ۰۵–۱۱ */
export function formatToman(value: number | null | undefined): string {
  return formatMoney(value, RIAL_DISPLAY)
}

/** @deprecated کوچ به useMoney()/parseMoneyInput از @/lib/money/display — کارت‌های ۰۶/۰۷/۱۰ */
export function parseTomanInput(raw: string): number | null {
  return parseMoneyInput(raw, RIAL_DISPLAY)
}
