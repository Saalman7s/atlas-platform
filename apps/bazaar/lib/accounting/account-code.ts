// فاز ۲۴ گام ۱ / کارت ۲ — نرمال‌سازی و اعتبارسنجی کد حساب.
// spec: docs/bazaar/features/accounting-suite.md بخش ۲-۱ · docs/bazaar/tasks/phase-24/PACK.md (ت۴، ت۵، ت۱۲)
//
// قاعدهٔ کد (بخش ۲-۱ سند، نسخهٔ «کسب‌وکار کوچک»): گروه ۱ رقم · کل ۲ رقم · معین ۴ رقم
// (رقم اول گروه، رقم دوم کل، دو رقم آخر معین) · تفصیلی `<معین>-<چهار رقم>`.
//
// ت۱۲: عرض کد یک پارامتر نسخهٔ کدینگ است، نه قاعدهٔ ثابت — تدبیر (نسخهٔ «استاندارد
// ایران») همان چهار سطح را با عرض ۲/۴/۶ دارد. پس هر تابع این فایل `levelWidths` را
// ورودی می‌گیرد؛ هیچ عدد عرضی این‌جا hardcode نمی‌شود.
import { toLatinDigits } from '@atlas/persian-text'

import type { AccountLevel, LevelWidths } from './types'

/** نسخه‌های دست‌نوشته (فروشگاهی/بازرگانی/تولیدی) — عرض کسب‌وکار کوچک، برگرفته از سند. */
export const BUSINESS_LEVEL_WIDTHS: LevelWidths = [1, 2, 4]

/** نسخهٔ «استاندارد ایران» (تدبیر / سازمان حسابرسی) — عرض واقعی یک نصب زنده. */
export const IRAN_STANDARD_LEVEL_WIDTHS: LevelWidths = [2, 4, 6]

const TAFSILI_SUFFIX_DIGITS = 4
const TAFSILI_SEPARATOR = '-'

const LEVEL_GROUP: AccountLevel = 'GROUP'
const LEVEL_KOL: AccountLevel = 'KOL'
const LEVEL_MOIN: AccountLevel = 'MOIN'
const LEVEL_TAFSILI: AccountLevel = 'TAFSILI'

function onlyDigits(value: string): boolean {
  return value.length > 0 && /^\d+$/.test(value)
}

/**
 * کد حساب ورودی کاربر (که ممکن است با کیبورد فارسی/عربی تایپ شده باشد) را به فرم
 * ذخیره‌سازی نرمال می‌کند: فقط ارقام لاتین، فاصلهٔ ابتدا/انتها حذف.
 *
 * ت۴: عمداً `normalizeBarcode` مصرف نمی‌شود — آن `[\s\-_]` را حذف می‌کند و کد تفصیلی
 * `1101-0001` را به `11010001` می‌شکند. `toLatinDigits` فقط ارقام را تبدیل می‌کند و
 * خط‌تیرهٔ تفصیلی را دست‌نخورده نگه می‌دارد.
 *
 * ⚠️ فاصلهٔ داخلی کد را عمداً حذف نمی‌کند (فقط ابتدا/انتها با `trim`) — کد حساب هیچ‌جای
 * سند فاصلهٔ داخلی مجاز ندارد؛ حذف خودکارش خطای تایپی کاربر را پنهان می‌کند به‌جای
 * نشان‌دادنش در `validateAccountCode`.
 */
export function normalizeAccountCode(raw: string): string {
  return toLatinDigits(raw).trim()
}

/**
 * سطح حساب را از **طول** کد نرمال‌شده استنتاج می‌کند. ورودی باید از قبل با
 * `normalizeAccountCode` نرمال شده باشد (ارقام لاتین) — این تابع خودش نرمال نمی‌کند،
 * چون قرار است هم روی کد تازهٔ کاربر و هم روی کد از‌قبل‌ذخیره‌شده در دیتابیس یکسان کار
 * کند و نرمال‌سازی پنهان دومی را گمراه‌کننده می‌کرد.
 */
export function inferLevelFromCode(code: string, levelWidths: LevelWidths): AccountLevel | null {
  const [groupWidth, kolWidth, moinWidth] = levelWidths

  if (code.includes(TAFSILI_SEPARATOR)) {
    const parts = code.split(TAFSILI_SEPARATOR)
    if (parts.length !== 2) return null
    const [moinPart, suffix] = parts
    if (moinPart.length === moinWidth && onlyDigits(moinPart) && suffix.length === TAFSILI_SUFFIX_DIGITS && onlyDigits(suffix)) {
      return LEVEL_TAFSILI
    }
    return null
  }

  if (!onlyDigits(code)) return null
  if (code.length === groupWidth) return LEVEL_GROUP
  if (code.length === kolWidth) return LEVEL_KOL
  if (code.length === moinWidth) return LEVEL_MOIN
  return null
}

/**
 * کد والد بلافصل را با برش پیشوند برمی‌گرداند. `null` برای گروه (بالاترین سطح).
 * فرض می‌کند `code` واقعاً همان `level` را دارد (یعنی از قبل `validateAccountCode` یا
 * `inferLevelFromCode` رد شده) — خودش دوباره طول را چک نمی‌کند.
 */
export function parentCodeOf(code: string, level: AccountLevel, levelWidths: LevelWidths): string | null {
  const [groupWidth, kolWidth, moinWidth] = levelWidths

  switch (level) {
    case LEVEL_GROUP:
      return null
    case LEVEL_KOL:
      return code.slice(0, groupWidth)
    case LEVEL_MOIN:
      return code.slice(0, kolWidth)
    case LEVEL_TAFSILI: {
      const moinPart = code.split(TAFSILI_SEPARATOR)[0]
      return moinPart && moinPart.length === moinWidth ? moinPart : null
    }
    default:
      return null
  }
}

export interface AccountCodeValidation {
  valid: boolean
  error?: string
}

/**
 * ناسازگاری سطح ادعاشده و طول کد را رد می‌کند — کد ۴رقمی که ادعا می‌کند «گروه» است،
 * با عرض `[1,2,4]` خطاست چون طول گروه باید ۱ باشد؛ ولی با عرض `[2,4,6]` طول ۴ برای
 * «کل» درست است. همین پارامتری‌بودن (ت۱۲) نقطهٔ اصلی این تابع است.
 */
export function validateAccountCode(code: string, level: AccountLevel, levelWidths: LevelWidths): AccountCodeValidation {
  const [groupWidth, kolWidth, moinWidth] = levelWidths

  if (level === LEVEL_TAFSILI) {
    const pattern = new RegExp(`^\\d{${moinWidth}}${escapeRegExp(TAFSILI_SEPARATOR)}\\d{${TAFSILI_SUFFIX_DIGITS}}$`)
    if (!pattern.test(code)) {
      return {
        valid: false,
        error: `کد تفصیلی باید به شکل «کد معین ${moinWidth} رقمی${TAFSILI_SEPARATOR}چهار رقم» باشد`,
      }
    }
    return { valid: true }
  }

  if (!onlyDigits(code)) {
    return { valid: false, error: 'کد باید فقط ارقام لاتین باشد (بدون فاصله یا خط‌تیره)' }
  }

  const expectedWidth = level === LEVEL_GROUP ? groupWidth : level === LEVEL_KOL ? kolWidth : moinWidth
  if (code.length !== expectedWidth) {
    return {
      valid: false,
      error: `طول کد «${code}» (${code.length} رقم) با سطح ${level} (عرض ${expectedWidth} رقم در این نسخهٔ کدینگ) نمی‌خواند`,
    }
  }

  return { valid: true }
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
