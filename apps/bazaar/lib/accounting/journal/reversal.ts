// فاز ۲۴ گام ۲ / کارت ۱۳ — ساخت ردیف‌های سند اصلاحی (ت۲۳، قاعدهٔ ۲ بخش ۴).
// spec: docs/bazaar/features/accounting-suite.md بخش ۲-۲ · docs/bazaar/tasks/phase-24/STEP-2-PACK.md (ت۲۳، کارت ۱۳)
//
// سند قطعی‌شده فقط با سند اصلاحی برمی‌گردد؛ هیچ `update` مستقیمی روی `JournalLine`های
// قدیمی. این تابع فقط **شکل** ردیف‌های سند تازه را می‌سازد — سرویس (کارت ۱۵) با همین
// خروجی، سند و ردیف‌های تازه را داخل تراکنش با `id`های تازه ایجاد می‌کند و
// `reversalOfId` را به سند اصلی وصل می‌کند. تابع خالص است: هیچ `id`ای تولید نمی‌کند و
// دیتابیس را لمس نمی‌کند.
import type { JournalLineForReversal, ReversalLine } from './types'

/**
 * بدهکار و بستانکار هر ردیف جابه‌جا می‌شوند؛ `accountId`/`costCenterId`/تفصیلی‌ها/ارز
 * عیناً منتقل می‌شوند؛ `lineNumber` از ۱ بازشماری می‌شود (ترتیب ورودی حفظ می‌شود، صرف‌نظر
 * از `lineNumber` قدیمی).
 */
export function buildReversalLines(lines: readonly JournalLineForReversal[]): ReversalLine[] {
  return lines.map((line, index) => ({
    lineNumber: index + 1,
    accountId: line.accountId,
    costCenterId: line.costCenterId,
    // جابه‌جایی طرفین — قلب سند اصلاحی.
    debit: line.credit,
    credit: line.debit,
    description: line.description,
    currencyCode: line.currencyCode,
    exchangeRate: line.exchangeRate,
    foreignAmount: line.foreignAmount,
    subsidiaries: line.subsidiaries.map((subsidiary) => ({ ...subsidiary })),
  }))
}
