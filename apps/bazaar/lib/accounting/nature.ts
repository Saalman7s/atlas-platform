// فاز ۲۴ گام ۲ / کارت ۱۳ — منطق خالص «ماهیت حساب» (ت۱۶).
// spec: docs/bazaar/features/accounting-suite.md بخش ۲-۲ · docs/bazaar/tasks/phase-24/STEP-2-PACK.md (ت۱۶، کارت ۱۳)
//
// 🔴 این فایل تنها جایی است که شدت ماهیت (`natureSeverity`) و جهت آن (`natureDirection`)
// مشتق می‌شود. هیچ کارت دیگری (API، UI، گزارش) اجازه ندارد `if (nature === 'STRICT_DEBIT')`
// بنویسد — همه از این دو تابع می‌خوانند. اگر این‌جا غلط باشد، هرچه از آن مصرف می‌کند
// (کارت ۱۵/۱۷/۲۰) غلط می‌شود.
//
// الگوی enum-بدون-import-زمان‌اجرا از apps/bazaar/lib/costing/expense-stage.ts —
// `$Enums` فقط تایپ است و با کامپایل حذف می‌شود، پس این فایل هیچ‌چیز از
// @prisma/bazaar-client را در زمان اجرا import نمی‌کند و vitest کلاینت Prisma را بار
// نمی‌کند.
import type { $Enums } from '@prisma/bazaar-client'

export type AccountNature = $Enums.AccountNature

export type NatureSeverity = 'NONE' | 'WARN' | 'BLOCK'
export type NatureDirection = 'DEBIT' | 'CREDIT'

/** برچسب فارسی هر مقدار ماهیت — منبع واحد برای UI و گزارش. */
export const ACCOUNT_NATURE_LABELS: Record<AccountNature, string> = {
  NONE: 'بدون کنترل',
  DEBIT: 'بدهکار',
  CREDIT: 'بستانکار',
  STRICT_DEBIT: 'اکیداً بدهکار',
  STRICT_CREDIT: 'اکیداً بستانکار',
}

/**
 * شدت کنترل ماهیت. `STRICT_*` → `BLOCK` (پاسخ API باید `422` بدهد)، `DEBIT`/`CREDIT` →
 * `WARN` (فقط در گزارش، سند رد نمی‌شود)، `NONE` → هیچ کنترلی.
 */
export function natureSeverity(nature: AccountNature): NatureSeverity {
  switch (nature) {
    case 'STRICT_DEBIT':
    case 'STRICT_CREDIT':
      return 'BLOCK'
    case 'DEBIT':
    case 'CREDIT':
      return 'WARN'
    case 'NONE':
      return 'NONE'
  }
}

/** جهت مجاز مانده بر اساس ماهیت. `NONE` جهت ندارد. */
export function natureDirection(nature: AccountNature): NatureDirection | null {
  switch (nature) {
    case 'DEBIT':
    case 'STRICT_DEBIT':
      return 'DEBIT'
    case 'CREDIT':
    case 'STRICT_CREDIT':
      return 'CREDIT'
    case 'NONE':
      return null
  }
}

export interface NatureCheckOk {
  ok: true
}

export interface NatureCheckFailed {
  ok: false
  severity: 'WARN' | 'BLOCK'
  message: string
}

export type NatureCheckResult = NatureCheckOk | NatureCheckFailed

/**
 * مانده‌ی یک حساب را در برابر ماهیتش می‌سنجد. `balance` عدد علامت‌دار است — مثبت یعنی
 * بدهکار، منفی یعنی بستانکار. مانده‌ی **صفر** همیشه `ok` است چون هیچ جهتی را نقض
 * نمی‌کند (مثلاً حسابی که هنوز هیچ سندی نخورده).
 */
export function checkBalanceAgainstNature(params: { nature: AccountNature; balance: number | bigint }): NatureCheckResult {
  const { nature, balance } = params
  const direction = natureDirection(nature)
  if (direction === null) return { ok: true }

  const isZero = typeof balance === 'bigint' ? balance === BigInt(0) : balance === 0
  if (isZero) return { ok: true }

  const isDebitBalance = typeof balance === 'bigint' ? balance > BigInt(0) : balance > 0
  const actualDirection: NatureDirection = isDebitBalance ? 'DEBIT' : 'CREDIT'
  if (actualDirection === direction) return { ok: true }

  const severity = natureSeverity(nature)
  if (severity === 'NONE') return { ok: true }

  const natureLabel = ACCOUNT_NATURE_LABELS[nature]
  const actualLabel = actualDirection === 'DEBIT' ? 'بدهکار' : 'بستانکار'
  return {
    ok: false,
    severity,
    message: `مانده‌ی این حساب ${actualLabel} شده، در حالی که ماهیتش «${natureLabel}» است`,
  }
}
