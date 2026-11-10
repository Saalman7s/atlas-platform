import { describe, expect, it } from 'vitest'
import { pickNearestCodingAncestor } from './pick-coding-ancestor'

// فاز ۲۷ کارت ۰۷ — زنجیرهٔ چهارسطحی self → parent → grandparent → root، دقیقاً
// همان ترتیب نزدیک‌ترین-اول که `loadAncestorChain` (کارت ۰۶) می‌دهد. بدون DB —
// دقیقاً همان مرز `lib/categories/inheritance-fold.test.ts` که فقط منطق خالصِ
// فولد را روی زنجیرهٔ دستی‌ساخته تست می‌کند.
const NOT_FOUND = 'یافت نشد'

describe('pickNearestCodingAncestor — زنجیرهٔ چهارسطحی', () => {
  it('فقط ریشه مقدار دارد ⟹ ریشه برمی‌گردد', () => {
    const chain = [
      { id: 'self', path: '/root/parent/grandparent/self/', value: null },
      { id: 'parent', path: '/root/parent/grandparent/', value: null },
      { id: 'grandparent', path: '/root/parent/', value: null },
      { id: 'root', path: '/root/', value: 'تحریر' },
    ]
    const result = pickNearestCodingAncestor(chain, NOT_FOUND)
    expect(result).toEqual({ ok: true, categoryId: 'root', path: '/root/', value: 'تحریر' })
  })

  it('گروه میانی و ریشه هر دو مقدار دارند، روی دو ستونِ متفاوت ⟹ دو ردیف متفاوت', () => {
    const skuPrefixChain = [
      { id: 'self', path: '/root/parent/grandparent/self/', value: null },
      { id: 'parent', path: '/root/parent/grandparent/', value: null },
      { id: 'grandparent', path: '/root/parent/', value: null }, // numericCode این‌جاست، نه skuPrefix
      { id: 'root', path: '/root/', value: 'تحریر' },
    ]
    const numericCodeChain = [
      { id: 'self', path: '/root/parent/grandparent/self/', value: null },
      { id: 'parent', path: '/root/parent/grandparent/', value: null },
      { id: 'grandparent', path: '/root/parent/', value: 7 },
      { id: 'root', path: '/root/', value: null }, // skuPrefix این‌جاست، نه numericCode
    ]

    const skuPrefix = pickNearestCodingAncestor(skuPrefixChain, NOT_FOUND)
    const numericCode = pickNearestCodingAncestor(numericCodeChain, NOT_FOUND)

    expect(skuPrefix).toEqual({ ok: true, categoryId: 'root', path: '/root/', value: 'تحریر' })
    expect(numericCode).toEqual({ ok: true, categoryId: 'grandparent', path: '/root/parent/', value: 7 })
    // دو ستون، دو نیای متفاوت — دقیقاً سناریوی کارت ۰۷
    expect(skuPrefix.ok && numericCode.ok && skuPrefix.categoryId !== numericCode.categoryId).toBe(true)
  })

  it('خودِ گره هم می‌تواند نیای کددار باشد — «نزدیک‌ترین» یعنی خودش هم کاندید است (Q1=الف: برگ معمولاً کددار نیست، ولی می‌تواند باشد)', () => {
    const chain = [{ id: 'self', path: '/root/self/', value: 'خودکار' }, { id: 'root', path: '/root/', value: 'ریشه' }]
    expect(pickNearestCodingAncestor(chain, NOT_FOUND)).toEqual({
      ok: true,
      categoryId: 'self',
      path: '/root/self/',
      value: 'خودکار',
    })
  })

  it('زنجیرهٔ خالی یا بی‌هیچ مقداری ⟹ خطای فارسیِ دادهشده', () => {
    expect(pickNearestCodingAncestor([], NOT_FOUND)).toEqual({ ok: false, error: NOT_FOUND })
    expect(
      pickNearestCodingAncestor(
        [{ id: 'a', path: '/a/', value: null }, { id: 'b', path: '/a/b/', value: undefined }],
        NOT_FOUND,
      ),
    ).toEqual({ ok: false, error: NOT_FOUND })
  })
})
