import { describe, expect, it } from 'vitest'
import { computeSellPrice } from './compute-sell-price'

// داده‌های واقعی فاکتور «شرکت گاز»، قیمت فروش تأییدشده توسط سعید (۱۴۰۵/۰۶/۰۶).
// ۰۴، ۱۴۰۵/۰۸/۱۰ (OQ-4): مبالغ ×۱۰ شدند — واحد ذخیره‌سازی اکنون ریال است؛ نسبت‌ها
// (و در نتیجه خروجی هر مورد) با پلهٔ ×۱۰شده بیت‌به‌بیت همان است.
const cases: Array<[string, number, number]> = [
  ['چسب ۱۲۳ کوچک',   1_500_000, 2_400_000],   // ≥ آستانه → گرد ۱۰۰ هزار، دقیقاً روی مضرب
  ['چسب برق سی بی اس', 348_000,   550_000],    // < آستانه → گرد ۵۰ هزار (۵۵۶٬۸۰۰)
  ['دفتر ۸۰ برگ',     1_100_000, 1_700_000],   // ≥ آستانه → گرد ۱۰۰ هزار (۱٬۷۶۰٬۰۰۰)
  ['دفترچه مدیر',      788_000,  1_250_000],   // < آستانه ولی فروشِ بالای ۱ میلیون → گرد ۵۰ هزار
  ['کیف کوله خلبانی', 9_200_000, 14_700_000],  // رقم درشت، همان ۶۰٪
]

describe('computeSellPrice', () => {
  it.each(cases)('%s: خرید %i → فروش %i', (_name, purchase, expected) => {
    expect(computeSellPrice(purchase, null).sellPrice).toBe(expected)
  })

  it('آستانه روی قیمت خرید است نه قیمت فروش', () => {
    // خرید ۷۸۸٬۰۰۰ زیر آستانه است هرچند فروشش ۱٬۲۶۰٬۸۰۰ بالای ۱٬۰۰۰٬۰۰۰ درمی‌آید
    expect(computeSellPrice(788_000, null).sellPrice).toBe(1_250_000)
    expect(computeSellPrice(1_000_000, null).sellPrice).toBe(1_600_000)
  })

  it('اگر دقیقاً روی مضرب بیفتد همان می‌ماند', () => {
    expect(computeSellPrice(1_500_000, null).sellPrice).toBe(2_400_000)
  })

  it('کالای تکراری: قیمت فعلی سیستم پیشنهاد می‌شود نه فرمول', () => {
    const r = computeSellPrice(800_000, { id: 'x', price: 1_280_000 })
    expect(r.sellPrice).toBe(1_280_000)   // تصحیح دستی حفظ می‌شود، نه ۱٬۲۵۰٬۰۰۰ فرمول
    expect(r.source).toBe('existing')
  })

  it('ورودی نامعتبر → نیاز به ورود دستی', () => {
    expect(computeSellPrice(0, null).needsReview).toBe(true)
  })
})
