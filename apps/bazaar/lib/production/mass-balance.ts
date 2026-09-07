// فیچر «واحد واقعی اندازه‌گیری» — «بررسی تراز تولید» (docs/bazaar/features/real-units.md).
//
// وقتی همهٔ ورودی‌ها و خروجی یک سند تولید در یک بُعد باشند (همه وزن، یا همه حجم)، Σ
// ورودی‌ها با خروجی قابل مقایسه است — «۱۴٬۰۰۰ گرم ورودی، ۱۳٬۶۵۰ گرم خروجی، اختلاف
// ۳۵۰ گرم». این افت طبیعی تولید است (تبخیر، ریزش، ضایعات)، نه خطا — پس فقط **نمایش**
// داده می‌شود، هرگز بلاک نمی‌کند. سازگار با تصمیم تثبیت‌شدهٔ بازار دربارهٔ کمبود ورودی
// و انحراف خروجی (هر دو بلاک نمی‌کنند).
//
// 🔴 وقتی بُعدها ناهمگون‌اند (وزن ← حجم، مثل تولید روغن از کره) این بررسی اصلاً اجرا
// نمی‌شود — نه فقط خاموش با یک نتیجهٔ خالی، بلکه هیچ محاسبه‌ای انجام نمی‌گیرد. مقایسهٔ
// گرم با میلی‌لیتر بی‌معنا است و هر تولید روغن الکی هشدار می‌گرفت.
import { BASE_UNIT_LABEL, type Dimension, getUnit, sameDimension } from '@/lib/units/catalog'

export interface MassBalanceInput {
  qtyBase: number
  unitCode: string | null
}

export interface MassBalanceResult {
  dimension: Dimension
  inputTotal: number
  outputTotal: number
  /** inputTotal − outputTotal — مثبت یعنی افت (متداول‌ترین حالت)، منفی یعنی خروجی از ورودی بیشتر */
  diff: number
}

/** `null` یعنی «قابل مقایسه نیست» — یا بُعدها ناهمگون‌اند، یا اصلاً ورودی‌ای نبوده. */
export function computeMassBalance(
  inputs: MassBalanceInput[],
  output: { qtyBase: number; unitCode: string | null },
): MassBalanceResult | null {
  if (inputs.length === 0) return null
  if (!inputs.every((i) => sameDimension(i.unitCode, output.unitCode))) return null

  const inputTotal = inputs.reduce((sum, i) => sum + i.qtyBase, 0)
  return {
    dimension: getUnit(output.unitCode).dimension,
    inputTotal,
    outputTotal: output.qtyBase,
    diff: inputTotal - output.qtyBase,
  }
}

export function formatMassBalanceMessage(balance: MassBalanceResult): string {
  const label = BASE_UNIT_LABEL[balance.dimension]
  const fa = (n: number) => n.toLocaleString('fa-IR')

  if (balance.diff === 0) {
    return `تراز تولید: ${fa(balance.inputTotal)} ${label} ورودی، ${fa(balance.outputTotal)} ${label} خروجی — دقیقاً برابر.`
  }
  if (balance.diff > 0) {
    return (
      `تراز تولید: ${fa(balance.inputTotal)} ${label} ورودی، ${fa(balance.outputTotal)} ${label} خروجی، ` +
      `اختلاف ${fa(balance.diff)} ${label}. این افت طبیعی تولید است (تبخیر/ریزش/ضایعات)، سند بلاک نشد.`
    )
  }
  return (
    `تراز تولید: ${fa(balance.inputTotal)} ${label} ورودی، ${fa(balance.outputTotal)} ${label} خروجی، ` +
    `خروجی ${fa(-balance.diff)} ${label} از مجموع ورودی‌ها بیشتر است — اگر اشتباه تایپی نیست، بی‌اشکال است.`
  )
}
