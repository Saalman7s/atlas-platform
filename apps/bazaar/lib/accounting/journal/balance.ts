// فاز ۲۴ گام ۲ / کارت ۱۳ — تعادل سند حسابداری (قاعدهٔ ۱ بخش ۴، ت۱۹).
// spec: docs/bazaar/features/accounting-suite.md بخش ۲-۲ · docs/bazaar/tasks/phase-24/STEP-2-PACK.md (ت۱۹، کارت ۱۳)
//
// این فایل فقط محاسبه و اعتبارسنجی می‌کند — سرویس (کارت ۱۵) همین توابع را داخل تراکنش
// روی داده‌ی تازه‌محاسبه‌شده صدا می‌زند، نه از ورودی کاربر. ستون `CHECK` دیتابیسی
// (migration.sql کارت ۱۲) لایهٔ دومِ همین تضمین است، نه جایگزینش.
import { formatRial, RIAL_UNIT_LABEL } from '../format'
import type { JournalLineBalanceInput } from './types'

export interface EntryTotals {
  totalDebit: bigint
  totalCredit: bigint
}

/** جمع بدهکار و بستانکار همهٔ ردیف‌ها. مبلغ‌ها ت۱۸: `bigint`، واحد ریال. */
export function computeEntryTotals(lines: readonly JournalLineBalanceInput[]): EntryTotals {
  let totalDebit = BigInt(0)
  let totalCredit = BigInt(0)
  for (const line of lines) {
    totalDebit += line.debit
    totalCredit += line.credit
  }
  return { totalDebit, totalCredit }
}

export interface BalanceCheckOk {
  ok: true
}

export interface BalanceCheckFailed {
  ok: false
  message: string
}

export type BalanceCheckResult = BalanceCheckOk | BalanceCheckFailed
}

/**
 * قواعد تعادل سند:
 *  ۱. دست‌کم دو ردیف.
 *  ۲. هر ردیف دقیقاً یک طرف ناصفر دارد (نه هر دو صفر، نه هر دو غیرصفر).
 *  ۳. جمع بدهکار و بستانکار برابرند.
 *  ۴. جمع ناصفر است — سند صفر-صفر متوازن است ولی بی‌معناست، پس رد می‌شود.
 */
export function validateEntryBalance(lines: readonly JournalLineBalanceInput[]): BalanceCheckResult {
  if (lines.length < 2) {
    return { ok: false, message: 'سند باید دست‌کم دو ردیف داشته باشد' }
  }

  for (const [index, line] of lines.entries()) {
    const debitIsZero = line.debit === BigInt(0)
    const creditIsZero = line.credit === BigInt(0)
    if (debitIsZero && creditIsZero) {
      return { ok: false, message: `ردیف ${index + 1} باید یکی از دو طرف بدهکار یا بستانکار را پر کند` }
    }
    if (!debitIsZero && !creditIsZero) {
      return { ok: false, message: `ردیف ${index + 1} نباید هم‌زمان بدهکار و بستانکار داشته باشد` }
    }
  }

  const { totalDebit, totalCredit } = computeEntryTotals(lines)

  if (totalDebit !== totalCredit) {
    return {
      ok: false,
      message: `سند متوازن نیست: بدهکار ${formatRial(String(totalDebit))} ${RIAL_UNIT_LABEL} در برابر بستانکار ${formatRial(String(totalCredit))} ${RIAL_UNIT_LABEL}`,
    }
  }

  if (totalDebit === BigInt(0)) {
    return { ok: false, message: 'سند نمی‌تواند صفر-صفر باشد' }
  }

  return { ok: true }
}
