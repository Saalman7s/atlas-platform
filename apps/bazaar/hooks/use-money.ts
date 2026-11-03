// کارت ۰۳ — نسخهٔ کلاینتیِ هستهٔ نمایش مبلغ (lib/money/display.ts)، بسته‌شده روی
// تنظیمات فروشگاه. ۷۰ از ۷۳ محل مصرف واقعی formatToman/parseTomanInput
// 'use client' دارند (PACK.md §«۳») — این hook مسیر همهٔ آن‌ها (جز ۳ مورد) است.
// spec: docs/bazaar/tasks/rial/PACK.md §«۳»،«۴»،«۵»
'use client'

import { useStoreSettings } from '@/providers/store-settings-provider'
import {
  formatMoney,
  formatMoneyInputValue,
  parseMoneyInput,
  rialEquivalentHint,
  resolveMoneyDisplay,
  type MoneySurface,
} from '@/lib/money/display'

/**
 * `surface` پیش‌فرض `'SCREEN'` است — فقط فیش فروش و برگهٔ چاپ لیبل (کارت ۰۵)
 * باید `'PRINT'` بدهند؛ هیچ صفحهٔ دیگری نباید این پیش‌فرض را عوض کند.
 */
export function useMoney(surface: MoneySurface = 'SCREEN') {
  const { settings } = useStoreSettings()
  const display = resolveMoneyDisplay(settings, surface)

  return {
    formatMoney: (rial: number | null | undefined) => formatMoney(rial, display),
    // کارت ۰۳b — رندر یک مقدار ریالی داخل `<input>` کنترل‌شده (رفت‌وبرگشتی با
    // parseMoneyInput بالا)؛ هرگز `rial.toLocaleString(...)` دستی ننویسید.
    moneyInputValue: (rial: number | null | undefined) => formatMoneyInputValue(rial, display),
    parseMoneyInput: (raw: string) => parseMoneyInput(raw, display),
    rialEquivalentHint: (rial: number | null) => rialEquivalentHint(rial, display),
    unitLabel: display.unitLabel,
    display,
  }
}
