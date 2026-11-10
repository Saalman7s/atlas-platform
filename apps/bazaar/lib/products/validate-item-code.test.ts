import { describe, expect, it } from 'vitest'
import { ITEM_CODE_MAX_LENGTH, validateItemCode } from './validate-item-code'

describe('validateItemCode', () => {
  it('خالی/نال را معتبر و «ارسال‌نشده» می‌داند (Q6: کد دستی اختیاری است)', () => {
    expect(validateItemCode(null)).toEqual({ ok: true, itemCode: '' })
    expect(validateItemCode(undefined)).toEqual({ ok: true, itemCode: '' })
  })

  it('رشتهٔ خالی یا فقط‌فاصله را رد می‌کند', () => {
    const empty = validateItemCode('')
    expect(empty.ok).toBe(false)
    if (!empty.ok) expect(empty.error).toMatch(/خالی/)

    const whitespace = validateItemCode('   ')
    expect(whitespace.ok).toBe(false)
    if (!whitespace.ok) expect(whitespace.error).toMatch(/خالی/)
  })

  it('رشتهٔ معتبر را trim شده برمی‌گرداند', () => {
    expect(validateItemCode('  A-1024  ')).toEqual({ ok: true, itemCode: 'A-1024' })
  })

  it('گذشتن از سقف طول را رد می‌کند', () => {
    const tooLong = 'x'.repeat(ITEM_CODE_MAX_LENGTH + 1)
    const result = validateItemCode(tooLong)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toMatch(String(ITEM_CODE_MAX_LENGTH))
  })

  it('دقیقاً روی سقف طول رد نمی‌کند', () => {
    const atLimit = 'x'.repeat(ITEM_CODE_MAX_LENGTH)
    expect(validateItemCode(atLimit)).toEqual({ ok: true, itemCode: atLimit })
  })
})
