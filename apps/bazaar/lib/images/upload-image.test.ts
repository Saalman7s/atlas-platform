import { describe, expect, it } from 'vitest'
import { parseImageKey } from './upload-image.server'

describe('parseImageKey', () => {
  it('کلید کالا را تفسیر می‌کند', () => {
    expect(parseImageKey('org-1/product/item-1-1700000000000.png')).toEqual({
      organizationId: 'org-1',
      kind: 'product',
      entityId: 'item-1',
    })
  })

  it('کلید برند را تفسیر می‌کند (کارت ۱۵ همین تابع را با kind: brand صدا می‌زند)', () => {
    expect(parseImageKey('org-1/brand/brand-9-1700000000001.webp')).toEqual({
      organizationId: 'org-1',
      kind: 'brand',
      entityId: 'brand-9',
    })
  })

  it('entityId با خط‌تیرهٔ UUID را درست از آخرین timestamp عددی جدا می‌کند', () => {
    const key = 'org-abc/product/11111111-2222-3333-4444-555555555555-1700000000002.jpeg'
    expect(parseImageKey(key)).toEqual({
      organizationId: 'org-abc',
      kind: 'product',
      entityId: '11111111-2222-3333-4444-555555555555',
    })
  })

  it('کلید بدون الگوی درست را null می‌دهد، نه throw', () => {
    expect(parseImageKey('not-a-valid-key')).toBeNull()
    expect(parseImageKey('org-1/invalid-kind/item-1-123.png')).toBeNull()
    expect(parseImageKey('org-1/product/item-no-timestamp.png')).toBeNull()
  })

  it('مقایسهٔ مالکیت — همان رشته‌ای که مسیر سرو با سازمان فعال کاربر مقایسه می‌کند', () => {
    const parsed = parseImageKey('org-1/product/item-1-1700000000000.png')
    expect(parsed?.organizationId === 'org-1').toBe(true)
    expect(parsed?.organizationId === 'org-2').toBe(false)
  })
})
