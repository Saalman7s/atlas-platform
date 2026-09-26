// فاز ۲۴ گام ۱ / کارت ۵ — منطق مشترک بین POST و PATCH که فقط سرور مصرف می‌کند:
// نرمال‌سازی کد، استنتاج سطح، اعتبارسنجی عرض، و تطبیق والدِ انتخاب‌شده با کدِ تازه.
//
// این‌جا لایهٔ نازکی روی توابع خالص کارت ۲ (lib/accounting/account-code.ts) است — منطق
// خودش تکرار نمی‌شود، فقط پیام خطای فارسی و شکل ورودی/خروجی مناسب route handler اضافه
// می‌شود. هیچ importی از دیتابیس این‌جا نیست تا هنوز خالص و به‌سادگی قابل‌آزمون بماند.
import {
  inferLevelFromCode,
  normalizeAccountCode,
  parentCodeOf,
  validateAccountCode,
} from '@/lib/accounting/account-code'
import type { AccountLevel, LevelWidths } from '@/lib/accounting/types'

export interface AccountCodeResolution {
  ok: true
  code: string
  level: AccountLevel
  expectedParentCode: string | null
}

export interface AccountCodeResolutionError {
  ok: false
  error: string
}

export function resolveAccountCode(
  rawCode: string,
  levelWidths: LevelWidths,
): AccountCodeResolution | AccountCodeResolutionError {
  const code = normalizeAccountCode(rawCode)

  const level = inferLevelFromCode(code, levelWidths)
  if (!level) {
    return {
      ok: false,
      error: `طول کد «${code}» با هیچ سطحی در این نسخهٔ کدینگ (عرض ${levelWidths.join('/')}) نمی‌خواند`,
    }
  }
  // سرفصل حساب‌ها (این کارت) فقط سه سطح گروه/کل/معین را می‌سازد — ردیف تفصیلی از
  // SubsidiaryAccount می‌آید، نه Account (ت۶: CRUD تفصیلی کار گام ۵ است).
  if (level === 'TAFSILI') {
    return {
      ok: false,
      error: 'کد به فرمت تفصیلی (با خط‌تیره) است — حساب‌های تفصیلی از بخش «ابعاد تفصیلی شناور» مدیریت می‌شوند، نه اینجا',
    }
  }

  const validation = validateAccountCode(code, level, levelWidths)
  if (!validation.valid) {
    return { ok: false, error: validation.error ?? 'کد حساب نامعتبر است' }
  }

  const expectedParentCode = parentCodeOf(code, level, levelWidths)
  return { ok: true, code, level, expectedParentCode }
}
