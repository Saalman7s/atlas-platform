// فاز ۱۷ گام ۳ (افزودهٔ ۱۴۰۵/۰۶/۱۵، سعید): هشدار انحراف خروجی.
//
// «گاهی یک محصول که بسته‌بندی می‌شود، آخرش کم می‌آید.»
//
// ⚠️ **بلاک نمی‌کند** — دقیقاً مثل کمبود ورودی. خروجی کمتر از انتظار یک واقعیت روزمرهٔ
// تولید است، نه خطای کاربر؛ کاری که سامانه باید بکند دیده‌کردنش است نه جلوگیری.
import {
  OUTPUT_VARIANCE_WARN_PERCENT,
  computeOutputYield,
} from '@/lib/production/compute-production-cost'

export function buildOutputYieldWarning(
  outputQty: number,
  expectedOutputQty: number | null | undefined,
): string[] {
  const { varianceQty, yieldPercent } = computeOutputYield(outputQty, expectedOutputQty)
  // انتظار نامعلوم ⟹ هیچ هشداری. سکوت این‌جا درست است: کاربری که انتظار ننوشته،
  // نباید سر هر ثبت یک هشدار بی‌محتوا ببیند.
  if (varianceQty === null || yieldPercent === null) return []

  const deviation = Math.abs(100 - yieldPercent)
  if (deviation <= OUTPUT_VARIANCE_WARN_PERCENT) return []

  const fa = (n: number) => n.toLocaleString('fa-IR')

  if (varianceQty > 0) {
    return [
      `خروجی از انتظار کمتر درآمد — انتظار ${fa(expectedOutputQty!)}، واقعی ${fa(outputQty)}، ` +
        `کسری ${fa(varianceQty)} (بازده ${fa(yieldPercent)}٪). ` +
        'سند ثبت شد؛ بهای واحد خروجی خودبه‌خود بالاتر رفته چون همان مقدار کمتر، کل بها را جذب می‌کند.',
    ]
  }
  return [
    `خروجی از انتظار بیشتر درآمد — انتظار ${fa(expectedOutputQty!)}، واقعی ${fa(outputQty)}، ` +
      `مازاد ${fa(-varianceQty)} (بازده ${fa(yieldPercent)}٪). ` +
      'اگر انتظار اشتباه وارد شده، اصلاحش کنید تا گزارش بازده گمراه‌کننده نشود.',
  ]
}
