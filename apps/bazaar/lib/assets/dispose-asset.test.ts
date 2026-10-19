// فاز ۲۱ کارت ۰۷: تست‌های `computeDisposal` — خالص، بدون ساعت و بدون DB.
import { describe, expect, it } from 'vitest'
import { computeDisposal, type DisposeAssetInput } from './dispose-asset'

/** پایهٔ مشترک — هر تست فقط تفاوتش را override می‌کند. */
function makeInput(overrides: Partial<DisposeAssetInput> = {}): DisposeAssetInput {
  return {
    cost: 1_000_000,
    priorAccumulatedDepreciation: 0,
    postedDepreciationTotal: 400_000, // bookValueAtDisposal پایه = 600,000
    proceeds: 0,
    kind: 'SALE',
    ...overrides,
  }
}

describe('computeDisposal — SALE با سود', () => {
  it('result > 0 ⟹ lossExpenseAmount = null', () => {
    const r = computeDisposal(makeInput({ kind: 'SALE', proceeds: 700_000 }))
    expect(r.bookValueAtDisposal).toBe(600_000)
    expect(r.result).toBe(100_000)
    expect(r.lossExpenseAmount).toBeNull()
  })
})

describe('computeDisposal — SALE با زیان', () => {
  it('result < 0 ⟹ lossExpenseAmount = قدر مطلق result', () => {
    const r = computeDisposal(makeInput({ kind: 'SALE', proceeds: 350_000 }))
    expect(r.bookValueAtDisposal).toBe(600_000)
    expect(r.result).toBe(-250_000)
    expect(r.lossExpenseAmount).toBe(250_000)
  })
})

describe('computeDisposal — SALE با عایدی دقیقاً برابر ارزش دفتری', () => {
  it('result === 0 ⟹ نه سود، نه زیان — lossExpenseAmount = null', () => {
    const r = computeDisposal(makeInput({ kind: 'SALE', proceeds: 600_000 }))
    expect(r.result).toBe(0)
    expect(r.lossExpenseAmount).toBeNull()
  })
})

describe('computeDisposal — SCRAP', () => {
  it('proceeds پیش‌فرض/اجباری صفر ⟹ کل ارزش دفتری زیان کامل می‌شود', () => {
    const r = computeDisposal(makeInput({ kind: 'SCRAP', proceeds: 0 }))
    expect(r.bookValueAtDisposal).toBe(600_000)
    expect(r.result).toBe(-600_000)
    expect(r.lossExpenseAmount).toBe(600_000)
  })

  it('عایدیِ غیرصفر برای SCRAP رد می‌شود', () => {
    expect(() => computeDisposal(makeInput({ kind: 'SCRAP', proceeds: 1 }))).toThrow(/باید صفر باشد/)
  })
})

describe('computeDisposal — LOSS', () => {
  it('مثل SCRAP: کل ارزش دفتری زیان کامل است', () => {
    const r = computeDisposal(makeInput({ kind: 'LOSS', proceeds: 0, postedDepreciationTotal: 1_000_000 }))
    expect(r.bookValueAtDisposal).toBe(0)
    expect(r.result).toBe(0)
    expect(r.lossExpenseAmount).toBeNull()
  })

  it('عایدیِ غیرصفر برای LOSS رد می‌شود', () => {
    expect(() => computeDisposal(makeInput({ kind: 'LOSS', proceeds: 5_000 }))).toThrow(/باید صفر باشد/)
  })
})

describe('computeDisposal — priorAccumulatedDepreciation در فرمول', () => {
  it('ارزش دفتری آغازین را هم کم می‌کند، نه فقط Σ DepreciationEntry', () => {
    const r = computeDisposal(
      makeInput({ cost: 1_000_000, priorAccumulatedDepreciation: 200_000, postedDepreciationTotal: 300_000, kind: 'SALE', proceeds: 500_000 }),
    )
    expect(r.bookValueAtDisposal).toBe(500_000) // 1,000,000 − 200,000 − 300,000
    expect(r.result).toBe(0)
  })
})

describe('computeDisposal — گاردهای ورودی', () => {
  it('عایدی منفی رد می‌شود', () => {
    expect(() => computeDisposal(makeInput({ kind: 'SALE', proceeds: -1 }))).toThrow(/منفی/)
  })

  it('ارزش دفتری منفی (دادهٔ ناسازگار) رد می‌شود، نه یک سود بی‌معنا', () => {
    expect(() =>
      computeDisposal(makeInput({ cost: 1_000_000, priorAccumulatedDepreciation: 0, postedDepreciationTotal: 1_200_000, kind: 'SALE', proceeds: 0 })),
    ).toThrow(/ارزش دفتری محاسبه‌شده منفی/)
  })
})
