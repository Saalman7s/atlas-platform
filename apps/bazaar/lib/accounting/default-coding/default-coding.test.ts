import { describe, expect, it } from 'vitest'

import type { ChartVariantKey, DefaultAccountSeed } from '../types'
import { buildDefaultChart } from './index'

const ALL_VARIANTS: ChartVariantKey[] = ['RETAIL', 'TRADING', 'MANUFACTURING', 'IRAN_STANDARD']

/**
 * بررسی می‌کند هر ردیف غیرگروهی یک `parentCode` دارد که خودش کد یک ردیف دیگر همان
 * آرایه است — این‌جا `buildAccountTree` (که روی `id`/`parentId` واقعی دیتابیس کار
 * می‌کند، نه `parentCode` خام) به‌عمد مصرف نمی‌شود؛ `DefaultAccountSeed` هنوز id ندارد
 * (ت۶ بند ۴ کارت ۲، تا کارت ۵ آن را در دیتابیس نسازد).
 */
function findDisconnectedRows(rows: DefaultAccountSeed[]): DefaultAccountSeed[] {
  const codes = new Set(rows.map((r) => r.code))
  return rows.filter((r) => r.parentCode !== null && !codes.has(r.parentCode))
}

describe.each(ALL_VARIANTS)('buildDefaultChart(%s)', (variant) => {
  const { rows, levelWidths } = buildDefaultChart(variant)

  it('حداقل یک ردیف دارد', () => {
    expect(rows.length).toBeGreaterThan(0)
  })

  it('هر ردیف غیرگروهی والد موجود در همان آرایه دارد (بند الف)', () => {
    expect(findDisconnectedRows(rows)).toEqual([])
  })

  it('هیچ کد تکراری در نسخه نیست (بند ب)', () => {
    const codes = rows.map((r) => r.code)
    expect(new Set(codes).size).toBe(codes.length)
  })

  it('هیچ نامی حرف عربی «ي» (U+064A) یا «ك» (U+0643) ندارد', () => {
    const withArabicChars = rows.filter((r) => /[يك]/.test(r.name))
    expect(withArabicChars).toEqual([])
  })

  it('systemKeyها در همین نسخه یکتا هستند (بند و)', () => {
    const systemKeys = rows.filter((r) => r.systemKey).map((r) => r.systemKey)
    expect(new Set(systemKeys).size).toBe(systemKeys.length)
  })

  it('levelWidths سه عدد صعودی است', () => {
    expect(levelWidths).toHaveLength(3)
    expect(levelWidths[0]).toBeLessThan(levelWidths[1])
    expect(levelWidths[1]).toBeLessThan(levelWidths[2])
  })
})

describe('چهار نسخه واقعاً متفاوتند، نه یکی با سه کپی (بند «مهم» ۲ کارت ۲)', () => {
  it('فروشگاهی، بازرگانی و تولیدی مجموعهٔ کد یکسانی ندارند', () => {
    const retailCodes = new Set(buildDefaultChart('RETAIL').rows.map((r) => r.code))
    const tradingCodes = new Set(buildDefaultChart('TRADING').rows.map((r) => r.code))
    const manufacturingCodes = new Set(buildDefaultChart('MANUFACTURING').rows.map((r) => r.code))
    expect(retailCodes).not.toEqual(tradingCodes)
    expect(tradingCodes).not.toEqual(manufacturingCodes)
    expect(retailCodes).not.toEqual(manufacturingCodes)
  })

  it('تولیدی سرفصل مواد اولیه/کار در جریان ساخت/سربار دارد که بازرگانی ندارد', () => {
    const manufacturingNames = buildDefaultChart('MANUFACTURING').rows.map((r) => r.name)
    const tradingNames = buildDefaultChart('TRADING').rows.map((r) => r.name)
    expect(manufacturingNames.some((n) => n.includes('کار در جریان ساخت'))).toBe(true)
    expect(manufacturingNames.some((n) => n.includes('سربار'))).toBe(true)
    expect(tradingNames.some((n) => n.includes('کار در جریان ساخت'))).toBe(false)
  })

  it('استاندارد ایران عرض [2,4,6] دارد، سه نسخهٔ دیگر [1,2,4]', () => {
    expect(buildDefaultChart('IRAN_STANDARD').levelWidths).toEqual([2, 4, 6])
    expect(buildDefaultChart('RETAIL').levelWidths).toEqual([1, 2, 4])
    expect(buildDefaultChart('TRADING').levelWidths).toEqual([1, 2, 4])
    expect(buildDefaultChart('MANUFACTURING').levelWidths).toEqual([1, 2, 4])
  })
})

describe('استاندارد ایران — شمارش دقیق طبق راستی‌آزمایی ساختاری سند (بند الف)', () => {
  const { rows } = buildDefaultChart('IRAN_STANDARD')

  it('۱۰ گروه / ۴۴ کل / ۳۱۰ معین است (۳۶۴ ردیف جمعاً)', () => {
    const counts = rows.reduce<Record<string, number>>((acc, r) => {
      acc[r.level] = (acc[r.level] ?? 0) + 1
      return acc
    }, {})
    expect(counts.GROUP).toBe(10)
    expect(counts.KOL).toBe(44)
    expect(counts.MOIN).toBe(310)
    expect(rows).toHaveLength(364)
  })

  it('هیچ ردیف تفصیلی ندارد — تدبیر در خروجی صفر تفصیلی داشت', () => {
    expect(rows.filter((r) => r.level === 'TAFSILI')).toHaveLength(0)
  })
})
