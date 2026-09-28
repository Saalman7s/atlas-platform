// فاز ۲۴ گام ۳ / کارت ۲۶ — تست کاتالوگ: SYSTEM_REPORTS و toDefinitionRow (ت۳۴).
//
// 🔴 این فایل عمداً از registry.ts فقط `toDefinitionRow` (تابع خالص) و از index.ts
// `SYSTEM_REPORTS` را import می‌کند — نه `ensureSystemReportDefinitions` را صدا
// می‌زند. registry.ts خودش `@/lib/db` را در سطح بالا import نمی‌کند (import پویا
// داخل خودِ تابع db-محور است)، پس همین import هم هیچ کلاینت Prisma ای بار نمی‌کند.
import { describe, expect, it } from 'vitest'

import { toDefinitionRow } from './registry'
import { SYSTEM_REPORTS } from './index'
import { TRIAL_BALANCE_DEFINITION } from './trial-balance'

describe('SYSTEM_REPORTS', () => {
  it('شامل تراز آزمایشی با dataset درست است', () => {
    expect(SYSTEM_REPORTS.some((def) => def.key === 'TRIAL_BALANCE')).toBe(true)
    expect(TRIAL_BALANCE_DEFINITION.dataset).toBe('JOURNAL_LINES')
  })

  it('کلیدها یکتا هستند', () => {
    const keys = SYSTEM_REPORTS.map((def) => def.key)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('همهٔ columnKeys هر گزینهٔ enum زیرمجموعهٔ کلیدهای واقعی columns است', () => {
    for (const def of SYSTEM_REPORTS) {
      const columnKeySet = new Set(def.columns.map((c) => c.key))
      for (const param of def.parameters) {
        for (const option of param.options ?? []) {
          if (!option.columnKeys) continue
          for (const key of option.columnKeys) {
            expect(columnKeySet.has(key)).toBe(true)
          }
        }
      }
    }
  })

  it('تراز آزمایشی پارامترهای الزامی ت۳۷/ت۳۸/ت۳۹ را دارد', () => {
    const paramKeys = TRIAL_BALANCE_DEFINITION.parameters.map((p) => p.key)
    expect(paramKeys).toEqual(
      expect.arrayContaining(['level', 'columnSet', 'dateFrom', 'dateTo', 'statuses', 'includeZeroRows']),
    )

    const statuses = TRIAL_BALANCE_DEFINITION.parameters.find((p) => p.key === 'statuses')
    // ت۳۹: DRAFT در پیش‌فرض نیست.
    expect(statuses?.default).toEqual(['REVIEWED', 'APPROVED', 'FINALIZED'])

    const includeZeroRows = TRIAL_BALANCE_DEFINITION.parameters.find((p) => p.key === 'includeZeroRows')
    expect(includeZeroRows?.default).toBe(false)
  })
})

describe('toDefinitionRow', () => {
  it('description نبود را به null تبدیل می‌کند', () => {
    const row = toDefinitionRow({
      key: 'X',
      title: 'عنوان',
      dataset: 'JOURNAL_LINES',
      parameters: [],
      columns: [],
    })
    expect(row.description).toBeNull()
    expect(row.grouping).toBeNull()
    expect(row.sort).toBeNull()
  })

  it('columns و parameters را دست‌نخورده منتقل می‌کند', () => {
    const row = toDefinitionRow(TRIAL_BALANCE_DEFINITION)
    expect(row.columns).toEqual(TRIAL_BALANCE_DEFINITION.columns)
    expect(row.parameters).toEqual(TRIAL_BALANCE_DEFINITION.parameters)
  })
})
