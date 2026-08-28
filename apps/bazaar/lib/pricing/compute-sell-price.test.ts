import { describe, expect, it } from 'vitest'
import { computeSellPrice } from './compute-sell-price'

// داده‌های واقعی فاکتور «شرکت گاز»، قیمت فروش تأییدشده توسط سعید (۱۴۰۵/۰۶/۰۶)
const cases: Array<[string, number, number]> = [
  ['چسب ۱۲۳ کوچک',   150_000, 240_000],    // ≥ آستانه → گرد ۱۰ هزار، دقیقاً روی مضرب
  ['چسب برق سی بی اس', 34_800,  55_000],    // < آستانه → گرد ۵ هزار (۵۵٬۶۸۰)
  ['دفتر ۸۰ برگ',     110_000, 170_000],    // ≥ آستانه → گرد ۱۰ هزار (۱۷۶٬۰۰۰)
  ['دفترچه مدیر',      78_800, 125_000],    // < آستانه ولی فروشِ بالای ۱۰۰ هزار → گرد ۵ هزار
  ['کیف کوله خلبانی', 920_000, 1_470_000],  // رقم درشت، همان ۶۰٪
]

describe('computeSellPrice', () => {
  it.each(cases)('%s: خرید %i → فروش %i', (_name, purchase, expected) => {
    expect(computeSellPrice(purchase, null).sellPrice).toBe(expected)
  })

  it('آستانه روی قیمت خرید است نه قیمت فروش', () => {
    // خرید ۷۸٬۸۰۰ زیر آستانه است هرچند فروشش ۱۲۶٬۰۸۰ بالای ۱۰۰٬۰۰۰ درمی‌آید
    expect(computeSellPrice(78_800, null).sellPrice).toBe(125_000)
    expect(computeSellPrice(100_000, null).sellPrice).toBe(160_000)
  })

  it('اگر دقیقاً روی مضرب بیفتد همان می‌ماند', () => {
    expect(computeSellPrice(150_000, null).sellPrice).toBe(240_000)
  })

  it('کالای تکراری: قیمت فعلی سیستم پیشنهاد می‌شود نه فرمول', () => {
    const r = computeSellPrice(80_000, { id: 'x', price: 128_000 })
    expect(r.sellPrice).toBe(128_000)   // تصحیح دستی حفظ می‌شود، نه ۱۲۵٬۰۰۰ فرمول
    expect(r.source).toBe('existing')
  })

  it('ورودی نامعتبر → نیاز به ورود دستی', () => {
    expect(computeSellPrice(0, null).needsReview).toBe(true)
  })
})
