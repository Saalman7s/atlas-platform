import { beforeEach, describe, expect, it, vi } from 'vitest'

const findMany = vi.fn()
vi.mock('@/lib/db', () => ({ db: { systemSetting: { findMany } } }))

const { getShareSettings } = await import('./share-settings')

describe('getShareSettings', () => {
  beforeEach(() => findMany.mockReset())

  it('مقادیر معتبر در دیتابیس → همان مقادیر', async () => {
    findMany.mockResolvedValue([
      { key: 'shares.issuanceFee', value: '750000' },
      { key: 'shares.minQuantity', value: '10' },
      { key: 'shares.maxQuantity', value: '50' },
    ])
    expect(await getShareSettings()).toEqual({ issuanceFee: 750000, minQuantity: 10, maxQuantity: 50 })
  })

  it('کلید کارمزد غایب → issuanceFee: null (بدون fallback عددی)', async () => {
    findMany.mockResolvedValue([])
    expect(await getShareSettings()).toEqual({ issuanceFee: null, minQuantity: 20, maxQuantity: 20 })
  })

  it('کلید کارمزد خالی (value: "") → issuanceFee: null', async () => {
    findMany.mockResolvedValue([
      { key: 'shares.issuanceFee', value: '' },
      { key: 'shares.minQuantity', value: '20' },
      { key: 'shares.maxQuantity', value: '20' },
    ])
    expect(await getShareSettings()).toEqual({ issuanceFee: null, minQuantity: 20, maxQuantity: 20 })
  })

  it('مقدار غیرعددی/اعشاری برای کارمزد → issuanceFee: null', async () => {
    findMany.mockResolvedValue([
      { key: 'shares.issuanceFee', value: 'abc' },
      { key: 'shares.minQuantity', value: '2.5' },
      { key: 'shares.maxQuantity', value: '-5' },
    ])
    expect(await getShareSettings()).toEqual({ issuanceFee: null, minQuantity: 20, maxQuantity: 20 })
  })

  it('maxQuantity کمتر از minQuantity ذخیره‌شده (نباید رخ دهد) → سقف به حداقل بالا کشیده می‌شود', async () => {
    findMany.mockResolvedValue([
      { key: 'shares.minQuantity', value: '30' },
      { key: 'shares.maxQuantity', value: '20' },
    ])
    expect(await getShareSettings()).toEqual({ issuanceFee: null, minQuantity: 30, maxQuantity: 30 })
  })

  it('کارمزد صفر معتبر است (صدور سهام رایگان)', async () => {
    findMany.mockResolvedValue([
      { key: 'shares.issuanceFee', value: '0' },
      { key: 'shares.minQuantity', value: '10' },
      { key: 'shares.maxQuantity', value: '50' },
    ])
    expect(await getShareSettings()).toEqual({ issuanceFee: 0, minQuantity: 10, maxQuantity: 50 })
  })
})
