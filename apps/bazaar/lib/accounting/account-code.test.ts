import { describe, expect, it } from 'vitest'

import {
  BUSINESS_LEVEL_WIDTHS,
  IRAN_STANDARD_LEVEL_WIDTHS,
  inferLevelFromCode,
  normalizeAccountCode,
  parentCodeOf,
  validateAccountCode,
} from './account-code'

describe('normalizeAccountCode — ت۴: ارقام لاتین در دیتابیس، خط‌تیرهٔ تفصیلی حفظ می‌شود', () => {
  it('ارقام فارسی به لاتین تبدیل می‌شوند', () => {
    expect(normalizeAccountCode('۱۱۰۱')).toBe('1101')
  })

  it('ارقام عربی-هندی هم به لاتین تبدیل می‌شوند', () => {
    expect(normalizeAccountCode('١١٠١')).toBe('1101')
  })

  it('خط‌تیرهٔ کد تفصیلی حذف نمی‌شود (برخلاف normalizeBarcode)', () => {
    expect(normalizeAccountCode('۱۱۰۱-۰۰۰۱')).toBe('1101-0001')
  })

  it('فاصلهٔ ابتدا/انتها حذف می‌شود، ولی کد لاتین خام هم دست‌نخورده می‌ماند', () => {
    expect(normalizeAccountCode('  1101  ')).toBe('1101')
  })
})

describe('inferLevelFromCode — ت۱۲: عرض کد پارامتر است، نه عدد ثابت', () => {
  it('با عرض کسب‌وکار کوچک [1,2,4]: طول ۱ گروه، ۲ کل، ۴ معین', () => {
    expect(inferLevelFromCode('1', BUSINESS_LEVEL_WIDTHS)).toBe('GROUP')
    expect(inferLevelFromCode('11', BUSINESS_LEVEL_WIDTHS)).toBe('KOL')
    expect(inferLevelFromCode('1101', BUSINESS_LEVEL_WIDTHS)).toBe('MOIN')
  })

  it('با عرض استاندارد ایران [2,4,6]: طول ۲ گروه، ۴ کل، ۶ معین', () => {
    expect(inferLevelFromCode('11', IRAN_STANDARD_LEVEL_WIDTHS)).toBe('GROUP')
    expect(inferLevelFromCode('1110', IRAN_STANDARD_LEVEL_WIDTHS)).toBe('KOL')
    expect(inferLevelFromCode('111001', IRAN_STANDARD_LEVEL_WIDTHS)).toBe('MOIN')
  })

  // این تست همان چیزی است که کارت ۲ (بخش تست پذیرش، بند ج) به‌طور صریح خواسته: «همان
  // کد 1110 با عرض اول چیزی و با عرض دوم چیز دیگری». کد 1110 در واقعیت یک «کل» تدبیر
  // است (`docs/core/research/accounting/data/tadbir-chart-of-accounts.tsv` ردیف ۲).
  // ⚠️ توضیح انحراف از متن دقیق کارت: متن کارت می‌گوید با عرض اول ([1,2,4]) نتیجه باید
  // «تفصیلی/نامعتبر» باشد. ولی با عرض [1,2,4] طول ۴ رقم دقیقاً برابر عرض تجمعی معین
  // است (۱+۱+۲) — یعنی از نظر طول محض این کد یک «معین» کاملاً معتبر است، نه نامعتبر.
  // آنچه واقعاً اثبات‌پذیر و درست است (و هدف ت۱۲ را زنده نگه می‌دارد) این است که **یک
  // کد ثابت با دو مجموعه‌عرض متفاوت به دو سطح متفاوت** می‌رسد: معین با عرض کسب‌وکار
  // کوچک، کل با عرض استاندارد ایران. همین رفتار پارامتری‌شدن را تست می‌کند؛ ادعای
  // «نامعتبر» در کارت جایگزین این تست دقیق‌تر و ریاضی‌درست شد.
  it('کد ۱۱۱۰ با عرض کسب‌وکار کوچک «معین» است و با عرض استاندارد ایران «کل»', () => {
    expect(inferLevelFromCode('1110', BUSINESS_LEVEL_WIDTHS)).toBe('MOIN')
    expect(inferLevelFromCode('1110', IRAN_STANDARD_LEVEL_WIDTHS)).toBe('KOL')
  })

  it('کد تفصیلی با هر دو عرض به‌درستی تشخیص داده می‌شود', () => {
    expect(inferLevelFromCode('1101-0001', BUSINESS_LEVEL_WIDTHS)).toBe('TAFSILI')
    expect(inferLevelFromCode('111001-0001', IRAN_STANDARD_LEVEL_WIDTHS)).toBe('TAFSILI')
  })

  it('طول نامعتبر (نه گروه، نه کل، نه معین) null برمی‌گرداند', () => {
    expect(inferLevelFromCode('111', BUSINESS_LEVEL_WIDTHS)).toBeNull()
  })

  it('کاراکتر غیرعددی (بدون خط‌تیره) null برمی‌گرداند', () => {
    expect(inferLevelFromCode('11a1', BUSINESS_LEVEL_WIDTHS)).toBeNull()
  })

  it('تفصیلی با پیشوند بدعرض null برمی‌گرداند', () => {
    // پیشوند ۳رقمی برای عرض معین ۴ (کسب‌وکار کوچک) — نامعتبر
    expect(inferLevelFromCode('110-0001', BUSINESS_LEVEL_WIDTHS)).toBeNull()
  })
})

describe('parentCodeOf', () => {
  it('گروه والد ندارد', () => {
    expect(parentCodeOf('1', 'GROUP', BUSINESS_LEVEL_WIDTHS)).toBeNull()
  })

  it('کل → پیشوند گروه', () => {
    expect(parentCodeOf('11', 'KOL', BUSINESS_LEVEL_WIDTHS)).toBe('1')
  })

  it('معین → پیشوند کل', () => {
    expect(parentCodeOf('1101', 'MOIN', BUSINESS_LEVEL_WIDTHS)).toBe('11')
  })

  it('تفصیلی → کد معین (بخش قبل از خط‌تیره)', () => {
    expect(parentCodeOf('1101-0001', 'TAFSILI', BUSINESS_LEVEL_WIDTHS)).toBe('1101')
  })

  it('با عرض استاندارد ایران هم درست کار می‌کند', () => {
    expect(parentCodeOf('111001', 'MOIN', IRAN_STANDARD_LEVEL_WIDTHS)).toBe('1110')
    expect(parentCodeOf('1110', 'KOL', IRAN_STANDARD_LEVEL_WIDTHS)).toBe('11')
  })
})

describe('validateAccountCode — ناسازگاری سطح ادعاشده و طول کد رد می‌شود', () => {
  it('کد ۴رقمی که ادعا می‌کند «گروه» است، با عرض [1,2,4] نامعتبر است', () => {
    expect(validateAccountCode('1101', 'GROUP', BUSINESS_LEVEL_WIDTHS).valid).toBe(false)
  })

  it('همان کد ۴رقمی به‌عنوان «کل» با عرض [2,4,6] معتبر است', () => {
    expect(validateAccountCode('1110', 'KOL', IRAN_STANDARD_LEVEL_WIDTHS).valid).toBe(true)
  })

  it('کد تفصیلی بدون خط‌تیره نامعتبر است', () => {
    const result = validateAccountCode('11010001', 'TAFSILI', BUSINESS_LEVEL_WIDTHS)
    expect(result.valid).toBe(false)
    expect(result.error).toBeTruthy()
  })

  it('کد تفصیلی درست‌شکل معتبر است', () => {
    expect(validateAccountCode('1101-0001', 'TAFSILI', BUSINESS_LEVEL_WIDTHS).valid).toBe(true)
  })

  it('کد با کاراکتر غیرعددی نامعتبر است', () => {
    expect(validateAccountCode('11a1', 'MOIN', BUSINESS_LEVEL_WIDTHS).valid).toBe(false)
  })
})
