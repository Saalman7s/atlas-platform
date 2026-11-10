import { describe, expect, it } from 'vitest'
import { buildChildPath, depthOf, isDescendantOf, parsePath, wouldCreateCycle } from './path'

describe('parsePath — نیاکان-اول/خود-آخر', () => {
  it('مسیر ریشه (بدون والد) فقط خودش را می‌دهد', () => {
    expect(parsePath('/root/')).toEqual(['root'])
  })

  it('مسیر چندسطحی به ترتیب ریشه→...→خودش', () => {
    expect(parsePath('/a/b/c/')).toEqual(['a', 'b', 'c'])
  })

  it('رشتهٔ بدون پیشوند/پسوند `/` نامعتبر است ⟹ آرایهٔ خالی', () => {
    expect(parsePath('a/b')).toEqual([])
    expect(parsePath('')).toEqual([])
  })
})

describe('depthOf — ریشه=۰', () => {
  it('ریشه عمق صفر دارد', () => {
    expect(depthOf('/root/')).toBe(0)
  })

  it('هر سطح یکی به عمق اضافه می‌کند', () => {
    expect(depthOf('/a/b/c/')).toBe(2)
  })
})

describe('isDescendantOf', () => {
  it('نسل راستین true است', () => {
    expect(isDescendantOf('/a/b/', '/a/')).toBe(true)
  })

  it('خودش نسل خودش نیست', () => {
    expect(isDescendantOf('/a/', '/a/')).toBe(false)
  })

  it('خواهر/برادر (پیشوند متفاوت) false است', () => {
    expect(isDescendantOf('/a/x/', '/a/y/')).toBe(false)
  })
})

describe('buildChildPath', () => {
  it('فرزند ریشه', () => {
    expect(buildChildPath('/', 'child')).toBe('/child/')
  })

  it('فرزند یک گرهٔ غیر-ریشه', () => {
    expect(buildChildPath('/root/', 'child')).toBe('/root/child/')
  })
})

describe('wouldCreateCycle — کارت ۰۶: «حداقل» چهارم مشخص‌شده در کارت', () => {
  const nodePath = '/root/parent/node/'

  it('زیردرخت خودِ گره ⟹ true (جابه‌جایی زیرِ فرزند خودش)', () => {
    const ownDescendantPath = '/root/parent/node/child/'
    expect(wouldCreateCycle(nodePath, ownDescendantPath)).toBe(true)
  })

  it('خودش به‌عنوان والد تازه هم true است', () => {
    expect(wouldCreateCycle(nodePath, nodePath)).toBe(true)
  })

  it('یک خواهر (هم‌سطح، بیرون از زیردرخت) ⟹ false', () => {
    const siblingPath = '/root/parent/sibling/'
    expect(wouldCreateCycle(nodePath, siblingPath)).toBe(false)
  })

  it('جد خودش (بالادست) ⟹ false — بردن زیرِ جد مجاز است', () => {
    expect(wouldCreateCycle(nodePath, '/root/')).toBe(false)
  })
})
