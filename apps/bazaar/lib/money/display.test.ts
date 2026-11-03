// کارت ۰۳ — تست هستهٔ نمایش مبلغ.
import { describe, expect, it } from 'vitest'
import {
  RIAL_LABEL,
  TOMAN_LABEL,
  formatMoney,
  formatMoneyInputValue,
  parseMoneyInput,
  resolveMoneyDisplay,
  rialEquivalentHint,
  type MoneyDisplay,
  type MoneyDisplaySettings,
} from './display'

const RIAL_DISPLAY: MoneyDisplay = { unit: 'RIAL', unitLabel: RIAL_LABEL }
const TOMAN_DISPLAY: MoneyDisplay = { unit: 'TOMAN', unitLabel: TOMAN_LABEL }

describe('resolveMoneyDisplay — جدول چهار ردیفی (OQ-5=الف, OQ-8)', () => {
  it('displayTomanInsteadOfRial=false ⇒ ریال، هر دامنه/سطحی', () => {
    const settings: MoneyDisplaySettings = {
      displayTomanInsteadOfRial: false,
      tomanDisplayScope: 'WHOLE_APP',
    }
    expect(resolveMoneyDisplay(settings, 'SCREEN')).toEqual(RIAL_DISPLAY)
    expect(resolveMoneyDisplay(settings, 'PRINT')).toEqual(RIAL_DISPLAY)
  })

  it('true + WHOLE_APP + SCREEN ⇒ تومان', () => {
    const settings: MoneyDisplaySettings = {
      displayTomanInsteadOfRial: true,
      tomanDisplayScope: 'WHOLE_APP',
    }
    expect(resolveMoneyDisplay(settings, 'SCREEN')).toEqual(TOMAN_DISPLAY)
  })

  it('true + WHOLE_APP + PRINT ⇒ تومان', () => {
    const settings: MoneyDisplaySettings = {
      displayTomanInsteadOfRial: true,
      tomanDisplayScope: 'WHOLE_APP',
    }
    expect(resolveMoneyDisplay(settings, 'PRINT')).toEqual(TOMAN_DISPLAY)
  })

  it('true + INVOICE_AND_PRINT + PRINT ⇒ تومان', () => {
    const settings: MoneyDisplaySettings = {
      displayTomanInsteadOfRial: true,
      tomanDisplayScope: 'INVOICE_AND_PRINT',
    }
    expect(resolveMoneyDisplay(settings, 'PRINT')).toEqual(TOMAN_DISPLAY)
  })

  it('true + INVOICE_AND_PRINT + SCREEN ⇒ ریال', () => {
    const settings: MoneyDisplaySettings = {
      displayTomanInsteadOfRial: true,
      tomanDisplayScope: 'INVOICE_AND_PRINT',
    }
    expect(resolveMoneyDisplay(settings, 'SCREEN')).toEqual(RIAL_DISPLAY)
  })
})

describe('formatMoney', () => {
  it('ریال — رقم فارسی و جداکنندهٔ هزارتایی', () => {
    expect(formatMoney(12345, RIAL_DISPLAY)).toBe('۱۲٬۳۴۵ ریال')
  })

  it('تومان — مضرب ۱۰، بدون ٫۰ اضافه', () => {
    expect(formatMoney(12350, TOMAN_DISPLAY)).toBe('۱٬۲۳۵ تومان')
  })

  it('تومان — غیرمضرب ۱۰، دقیقاً یک رقم اعشار', () => {
    expect(formatMoney(12345, TOMAN_DISPLAY)).toBe('۱٬۲۳۴٫۵ تومان')
  })

  it('منفی — علامت و گروه‌بندی حفظ می‌شود (AssetDisposal.result)', () => {
    const expected = `${(-1234.5).toLocaleString('fa-IR', { maximumFractionDigits: 1 })} تومان`
    expect(formatMoney(-12345, TOMAN_DISPLAY)).toBe(expected)
  })

  it('null ⇒ "—"', () => {
    expect(formatMoney(null, RIAL_DISPLAY)).toBe('—')
    expect(formatMoney(null, TOMAN_DISPLAY)).toBe('—')
  })

  it('undefined ⇒ "—"', () => {
    expect(formatMoney(undefined, TOMAN_DISPLAY)).toBe('—')
  })
})

describe('parseMoneyInput — round-trip با formatMoney', () => {
  it('ریال: مقدار صحیح', () => {
    const x = 12345
    expect(parseMoneyInput(formatMoney(x, RIAL_DISPLAY), RIAL_DISPLAY)).toBe(x)
  })

  it('تومان: غیرمضرب ۱۰ — بی‌اتلاف (NQ-3=الف)', () => {
    const x = 12345
    expect(parseMoneyInput(formatMoney(x, TOMAN_DISPLAY), TOMAN_DISPLAY)).toBe(x)
  })

  it('تومان: مضرب ۱۰', () => {
    const x = 12350
    expect(parseMoneyInput(formatMoney(x, TOMAN_DISPLAY), TOMAN_DISPLAY)).toBe(x)
  })

  it('تومان: تایپ مستقیم «۱۲۳۴٫۵» ⇒ ۱۲۳۴۵ ریال (NQ-3=الف)', () => {
    expect(parseMoneyInput('1234.5', TOMAN_DISPLAY)).toBe(12345)
  })

  it('رشتهٔ خالی/بی‌رقم ⇒ null', () => {
    expect(parseMoneyInput('', RIAL_DISPLAY)).toBeNull()
    expect(parseMoneyInput('تومان', TOMAN_DISPLAY)).toBeNull()
  })
})

describe('formatMoneyInputValue — کارت ۰۳b', () => {
  it('null/undefined ⇒ رشتهٔ خالی', () => {
    expect(formatMoneyInputValue(null, RIAL_DISPLAY)).toBe('')
    expect(formatMoneyInputValue(undefined, TOMAN_DISPLAY)).toBe('')
  })

  it('۰ ⇒ "۰" (رقم لاتین، بدون برچسب)', () => {
    expect(formatMoneyInputValue(0, RIAL_DISPLAY)).toBe('0')
    expect(formatMoneyInputValue(0, TOMAN_DISPLAY)).toBe('0')
  })

  const roundTripCases = [0, 10, 12345, 12350, 1_000_000_000, -12345]

  it.each(roundTripCases)('رفت‌وبرگشت زیر ریال برای %d', (x) => {
    expect(parseMoneyInput(formatMoneyInputValue(x, RIAL_DISPLAY), RIAL_DISPLAY)).toBe(x)
  })

  it.each(roundTripCases)('رفت‌وبرگشت زیر تومان برای %d', (x) => {
    expect(parseMoneyInput(formatMoneyInputValue(x, TOMAN_DISPLAY), TOMAN_DISPLAY)).toBe(x)
  })

  it('تومان — بدون برچسب/جداکننده، ارقام لاتین', () => {
    expect(formatMoneyInputValue(12345, TOMAN_DISPLAY)).toBe('1234.5')
    expect(formatMoneyInputValue(12350, TOMAN_DISPLAY)).toBe('1235')
  })

  it('خطِ باز (کارت ۰۳b، تایپ پیوسته زیر تومان): «۵» سپس «۰» ⇒ ۵۰ سپس ۵۰۰ ریال، نه ضرب مکرر در ۱۰', () => {
    // شبیه‌سازی یک `<input>` کنترل‌شده: مقدار نمایشی هر بار از رویِ مقدار
    // *ریالیِ ذخیره‌شده* با moneyInputValue بازسازی می‌شود (نه از متن قبلی) —
    // این دقیقاً همان چیزی است که باگ کارت ۰۳b را برطرف می‌کند.
    const afterFirstKey = parseMoneyInput('5', TOMAN_DISPLAY)
    expect(afterFirstKey).toBe(50)

    const displayedAfterFirstKey = formatMoneyInputValue(afterFirstKey, TOMAN_DISPLAY)
    expect(displayedAfterFirstKey).toBe('5') // نه «۵۰» — وگرنه کلیدخورد بعدی ۱۰ برابر می‌شد

    const afterSecondKey = parseMoneyInput(`${displayedAfterFirstKey}0`, TOMAN_DISPLAY)
    expect(afterSecondKey).toBe(500)
  })
})

describe('rialEquivalentHint — OQ-9=ب', () => {
  it('زیر ریال چیزی برنمی‌گرداند', () => {
    expect(rialEquivalentHint(12345, RIAL_DISPLAY)).toBeNull()
  })

  it('زیر تومان معادل ریالی را برمی‌گرداند', () => {
    expect(rialEquivalentHint(12345, TOMAN_DISPLAY)).toBe('معادل ۱۲٬۳۴۵ ریال')
  })

  it('null ⇒ null', () => {
    expect(rialEquivalentHint(null, TOMAN_DISPLAY)).toBeNull()
  })
})
