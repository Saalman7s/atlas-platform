// فاز ۲۴ گام ۳ / کارت ۲۶ — تست runReport: تعریف تراز + dataset ساختگی → ReportResult.
//
// 🔴 هیچ‌کدام از این تست‌ها db واقعی نمی‌خواهد — `deps.dataset` همیشه یک fixture
// دست‌ساز برمی‌گرداند، پس مسیر پویای import('./datasets/journal-lines') در runner.ts
// هرگز در این فایل اجرا نمی‌شود.
import { describe, expect, it } from 'vitest'

import { runReport } from './runner'
import type { DatasetFn, RawAggregateRow, ReportDefinitionShape } from './types'
import type { ReportScope } from './scope'
import { TRIAL_BALANCE_DEFINITION } from './catalogue/trial-balance'
import { GENERAL_LEDGER_DEFINITION, JOURNAL_BOOK_DEFINITION, SUBSIDIARY_LEDGER_DEFINITION } from './catalogue/ledgers'

// ReportScope فقط از resolveReportScope (scope.ts) ساخته می‌شود — این فیکسچر تست
// عمداً همان cast صریح را می‌زند که scope.ts در کامنتش هشدار داده، فقط برای اینکه یک
// شیء سازگار با تایپ در اختیار runner بگذاریم، بدون لمس session/db واقعی.
function fakeScope(): ReportScope {
  return { organizationId: 'org-1', bookSetId: 'book-1', bookLabel: 'دفتر رسمی' } as unknown as ReportScope
}

function baseParams(overrides: Record<string, unknown> = {}) {
  return {
    level: 'MOIN',
    columnSet: 'FOUR',
    dateFrom: '2026-01-01',
    dateTo: '2026-12-29',
    ...overrides,
  }
}

function makeRow(partial: {
  accountId: string
  code: string
  level: RawAggregateRow['level']
  parentId: string | null
  nature?: RawAggregateRow['nature']
  turnoverDebit?: bigint
  turnoverCredit?: bigint
  openingDebit?: bigint
  openingCredit?: bigint
}): RawAggregateRow {
  return {
    accountId: partial.accountId,
    code: partial.code,
    name: partial.code,
    level: partial.level,
    parentId: partial.parentId,
    nature: partial.nature ?? 'NONE',
    openingDebit: partial.openingDebit ?? BigInt(0),
    openingCredit: partial.openingCredit ?? BigInt(0),
    turnoverDebit: partial.turnoverDebit ?? BigInt(0),
    turnoverCredit: partial.turnoverCredit ?? BigInt(0),
  }
}

// دو کل، هر کدام دقیقاً یک معین فعال — رول‌آپ به کل صرفاً تغییرنام است (بدون خنثی‌شدن
// بدهکار/بستانکار داخل یک بستهٔ ادغام‌شده)، پس جمع فوتر بین دو سطح باید عیناً یکی
// بماند؛ ولی تعداد ردیف کل کمتر از معین است چون k1 دو فرزند دارد.
function fourAccountFixture(): RawAggregateRow[] {
  return [
    makeRow({ accountId: 'g1', code: '1', level: 'GROUP', parentId: null }),
    makeRow({ accountId: 'k1', code: '11', level: 'KOL', parentId: 'g1' }),
    makeRow({ accountId: 'k2', code: '12', level: 'KOL', parentId: 'g1' }),
    makeRow({ accountId: 'm1', code: '1101', level: 'MOIN', parentId: 'k1', turnoverDebit: BigInt(300000) }),
    makeRow({ accountId: 'm1b', code: '1102', level: 'MOIN', parentId: 'k1', turnoverDebit: BigInt(200000) }),
    makeRow({ accountId: 'm2', code: '1201', level: 'MOIN', parentId: 'k2', turnoverCredit: BigInt(500000) }),
  ]
}

function datasetFrom(rows: RawAggregateRow[]): DatasetFn {
  return async () => rows
}

describe('runReport', () => {
  it('در سطح کل، جمع ستون بدهکار با جمع ستون بستانکار فوتر برابر است (رشته)', async () => {
    const result = await runReport(fakeScope(), TRIAL_BALANCE_DEFINITION, baseParams({ level: 'KOL' }), {
      dataset: datasetFrom(fourAccountFixture()),
    })
    expect(result.footer.closingDebit).toBe(result.footer.closingCredit)
    expect(typeof result.footer.closingDebit).toBe('string')
  })

  it('در سطح معین ردیف بیشتری نسبت به کل دارد ولی فوترها یکی است — رول‌آپ فقط نمایش را عوض می‌کند', async () => {
    const kolResult = await runReport(fakeScope(), TRIAL_BALANCE_DEFINITION, baseParams({ level: 'KOL' }), {
      dataset: datasetFrom(fourAccountFixture()),
    })
    const moinResult = await runReport(fakeScope(), TRIAL_BALANCE_DEFINITION, baseParams({ level: 'MOIN' }), {
      dataset: datasetFrom(fourAccountFixture()),
    })

    expect(moinResult.groups[0].rows.length).toBeGreaterThan(kolResult.groups[0].rows.length)
    expect(moinResult.footer).toEqual(kolResult.footer)
  })

  it('تراز آزمایشی یک گروه با key: null و بدون سربرگ/جمع‌میانی است (ت۴۹)', async () => {
    const result = await runReport(fakeScope(), TRIAL_BALANCE_DEFINITION, baseParams(), {
      dataset: datasetFrom(fourAccountFixture()),
    })
    expect(result.groups).toHaveLength(1)
    expect(result.groups[0].key).toBeNull()
    expect(result.groups[0].header).toBeNull()
    expect(result.groups[0].subtotal).toBeNull()
  })

  it('شش‌ستونه — وقتی همهٔ گردش داخل بازه است، ستون‌های ابتدای دوره صفرند و مانده = ابتدا + گردش', async () => {
    const rows: RawAggregateRow[] = [
      makeRow({ accountId: 'm1', code: '1101', level: 'MOIN', parentId: null, turnoverDebit: BigInt(70000) }),
    ]
    const result = await runReport(fakeScope(), TRIAL_BALANCE_DEFINITION, baseParams({ columnSet: 'SIX' }), {
      dataset: datasetFrom(rows),
    })
    const row = result.groups[0].rows.find((r) => r.key === 'm1')!
    expect(row.values.openingDebit).toBe('0')
    expect(row.values.openingCredit).toBe('0')
    expect(BigInt(row.values.closingDebit)).toBe(BigInt(row.values.openingDebit) + BigInt(row.values.turnoverDebit))
    expect(row.values.closingDebit).toBe('70000')
  })

  it('ماهیت CREDIT با ماندهٔ بدهکار هشدار WARN می‌گیرد؛ NONE چیزی نمی‌گیرد (ت۴۴)', async () => {
    const rows: RawAggregateRow[] = [
      makeRow({ accountId: 'a', code: '1101', level: 'MOIN', parentId: null, nature: 'CREDIT', turnoverDebit: BigInt(1000) }),
      makeRow({ accountId: 'b', code: '1102', level: 'MOIN', parentId: null, nature: 'NONE', turnoverDebit: BigInt(1000) }),
    ]
    const result = await runReport(fakeScope(), TRIAL_BALANCE_DEFINITION, baseParams(), {
      dataset: datasetFrom(rows),
    })
    const rowA = result.groups[0].rows.find((r) => r.key === 'a')!
    const rowB = result.groups[0].rows.find((r) => r.key === 'b')!
    expect(rowA.warning?.severity).toBe('WARN')
    expect(rowB.warning).toBeUndefined()
  })

  it('ردیف بدون هیچ گردش/ماندهٔ ابتدایی به‌صورت پیش‌فرض حذف می‌شود', async () => {
    const rows: RawAggregateRow[] = [makeRow({ accountId: 'z', code: '1999', level: 'MOIN', parentId: null })]
    const result = await runReport(fakeScope(), TRIAL_BALANCE_DEFINITION, baseParams(), {
      dataset: datasetFrom(rows),
    })
    expect(result.groups[0].rows).toHaveLength(0)

    const withZero = await runReport(fakeScope(), TRIAL_BALANCE_DEFINITION, baseParams({ includeZeroRows: true }), {
      dataset: datasetFrom(rows),
    })
    expect(withZero.groups[0].rows).toHaveLength(1)
  })

  it('meta واحد/دفتر/بازه/سطح/مجموعه‌ستون/وضعیت را به فارسی حاضرِ چاپ می‌دهد', async () => {
    const result = await runReport(
      fakeScope(),
      TRIAL_BALANCE_DEFINITION,
      baseParams({ level: 'KOL', columnSet: 'TWO' }),
      { dataset: datasetFrom(fourAccountFixture()) },
    )
    expect(result.meta.unit).toBe('واحد: ریال')
    expect(result.meta.book).toBe('دفتر رسمی')
    expect(result.meta.level).toBe('کل')
    expect(result.meta.columnSet).toBe('دو ستونه')
    expect(result.meta.statuses).toContain('بررسی‌شده')
    expect(result.meta.truncated).toBe(false)
  })

  it('پارامتر الزامیِ بدون پیش‌فرض که داده نشود throw می‌کند', async () => {
    const { dateFrom: _omit, ...rest } = baseParams()
    await expect(
      runReport(fakeScope(), TRIAL_BALANCE_DEFINITION, rest, { dataset: datasetFrom([]) }),
    ).rejects.toThrow(/الزامی/)
  })
})

// ─── کارت ۳۶ — مسیر گروه‌بندی‌شدهٔ واقعی (ت۴۹) ─────────────────────────────────

describe('runReport — دفتر کل/معین با definition.grouping واقعی (کارت ۳۶)', () => {
  it('در سطح کل ۲ گروه می‌سازد، هر گروه سربرگ و جمع‌میانی غیر null دارد', async () => {
    const result = await runReport(fakeScope(), GENERAL_LEDGER_DEFINITION, baseParams({ level: 'KOL' }), {
      dataset: datasetFrom(fourAccountFixture()),
    })

    expect(result.groups.length).toBe(2)
    for (const group of result.groups) {
      expect(group.key).not.toBeNull()
      expect(group.header).not.toBeNull()
      expect(group.subtotal).not.toBeNull()
    }
  })

  it('جمع فوتر کل گزارش با جمع روی همهٔ جمع‌میانی‌های گروه برابر است (رد پذیرش ۳)', async () => {
    const result = await runReport(fakeScope(), GENERAL_LEDGER_DEFINITION, baseParams({ level: 'KOL' }), {
      dataset: datasetFrom(fourAccountFixture()),
    })

    const sumFromGroups = result.groups.reduce(
      (acc, group) => acc + BigInt(group.subtotal!.turnoverDebit),
      BigInt(0),
    )
    expect(sumFromGroups.toString()).toBe(result.footer.turnoverDebit)
    expect(result.footer.turnoverDebit).toBe(result.footer.turnoverCredit)
  })

  it('در سطح معین ردیف/گروه بیشتری نسبت به کل دارد ولی فوترها یکی می‌ماند (رد پذیرش ۵)', async () => {
    const kolResult = await runReport(fakeScope(), GENERAL_LEDGER_DEFINITION, baseParams({ level: 'KOL' }), {
      dataset: datasetFrom(fourAccountFixture()),
    })
    const moinResult = await runReport(fakeScope(), SUBSIDIARY_LEDGER_DEFINITION, baseParams({ level: 'MOIN' }), {
      dataset: datasetFrom(fourAccountFixture()),
    })

    expect(moinResult.groups.length).toBeGreaterThan(kolResult.groups.length)
    expect(moinResult.footer).toEqual(kolResult.footer)
  })

  it('تراز آزمایشی (grouping: null) دست‌نخورده می‌ماند — یک گروه تباهیده، بدون سربرگ/جمع‌میانی (رد پذیرش ۴)', async () => {
    const result = await runReport(fakeScope(), TRIAL_BALANCE_DEFINITION, baseParams({ level: 'KOL' }), {
      dataset: datasetFrom(fourAccountFixture()),
    })
    expect(result.groups).toHaveLength(1)
    expect(result.groups[0].key).toBeNull()
    expect(result.groups[0].header).toBeNull()
    expect(result.groups[0].subtotal).toBeNull()
  })
})

// ─── کارت ۳۶ — ردیف سطح‌سند (دفتر روزنامه) ────────────────────────────────────

function makeLineRow(partial: {
  accountId: string
  documentNumber: string
  entryDate: Date
  accountCode: string
  accountName?: string
  turnoverDebit?: bigint
  turnoverCredit?: bigint
}): RawAggregateRow {
  return {
    accountId: partial.accountId,
    code: partial.accountCode,
    name: partial.accountName ?? partial.accountCode,
    level: 'TAFSILI',
    parentId: null,
    nature: 'NONE',
    openingDebit: BigInt(0),
    openingCredit: BigInt(0),
    turnoverDebit: partial.turnoverDebit ?? BigInt(0),
    turnoverCredit: partial.turnoverCredit ?? BigInt(0),
    line: {
      documentNumber: partial.documentNumber,
      entryDate: partial.entryDate,
      description: `سند ${partial.documentNumber}`,
    },
  }
}

describe('runReport — دفتر روزنامه: ردیف خطی، شش ستون، ترتیب زمانی (کارت ۳۶)', () => {
  function journalBookParams(overrides: Record<string, unknown> = {}) {
    return { dateFrom: '2026-01-01', dateTo: '2026-12-29', ...overrides }
  }

  it('کد/نام حساب overload نمی‌شوند و شمارهٔ سند/تاریخ ستون جدا دارند', async () => {
    const rows = [
      makeLineRow({
        accountId: 'l1',
        documentNumber: '1',
        entryDate: new Date('2026-01-05T00:00:00.000Z'),
        accountCode: '1101',
        accountName: 'صندوق',
        turnoverDebit: BigInt(1000),
      }),
    ]
    const result = await runReport(fakeScope(), JOURNAL_BOOK_DEFINITION, journalBookParams(), {
      dataset: datasetFrom(rows),
    })

    expect(result.groups).toHaveLength(1) // grouping: null برای دفتر روزنامه
    const row = result.groups[0].rows[0]
    expect(row.values.documentNumber).toBe('1')
    expect(row.values.code).toBe('1101')
    expect(row.values.name).toBe('صندوق')
    expect(typeof row.values.entryDate).toBe('string')
    expect(row.values.entryDate.length).toBeGreaterThan(0)
  })

  it('ترتیب کل (entryDate ← شماره سند ← ردیف) حفظ می‌شود، نه ترتیب الفبایی کد حساب', async () => {
    // عمداً حساب‌های با کد نزولی نسبت به ترتیب زمانی، تا اگر رول‌آپ دوباره بر مبنای
    // «کد» مرتب کند (که فقط برای گزارش‌های حساب‌محور درست است)، این تست شکست بخورد.
    const rows = [
      makeLineRow({ accountId: 'l1', documentNumber: '1', entryDate: new Date('2026-01-01'), accountCode: '9001', turnoverDebit: BigInt(1000) }),
      makeLineRow({ accountId: 'l2', documentNumber: '2', entryDate: new Date('2026-01-02'), accountCode: '1101', turnoverCredit: BigInt(1000) }),
      makeLineRow({ accountId: 'l3', documentNumber: '3', entryDate: new Date('2026-01-03'), accountCode: '5001', turnoverDebit: BigInt(500) }),
    ]
    const result = await runReport(fakeScope(), JOURNAL_BOOK_DEFINITION, journalBookParams(), {
      dataset: datasetFrom(rows),
      })
    const order = result.groups[0].rows.map((r) => r.values.documentNumber)
    expect(order).toEqual(['1', '2', '3'])
  })

  it('اجرای دوباره با پارامترهای یکسان، JSON یکسان می‌دهد (رد پذیرش ۸)', async () => {
    const rows = [
      makeLineRow({ accountId: 'l1', documentNumber: '1', entryDate: new Date('2026-01-01'), accountCode: '9001', turnoverDebit: BigInt(1000) }),
      makeLineRow({ accountId: 'l2', documentNumber: '2', entryDate: new Date('2026-01-02'), accountCode: '1101', turnoverCredit: BigInt(1000) }),
    ]
    const first = await runReport(fakeScope(), JOURNAL_BOOK_DEFINITION, journalBookParams(), {
      dataset: datasetFrom(rows),
    })
    const second = await runReport(fakeScope(), JOURNAL_BOOK_DEFINITION, journalBookParams(), {
      dataset: datasetFrom(rows),
    })
    expect(JSON.stringify(first)).toBe(JSON.stringify(second))
  })
})

// ─── کارت ۳۶ — buildGroups با چند ردیف در یک گروه (دفاتر امروز هیچ‌کدام این حالت را
// نمی‌سازند چون JOURNAL_LINES از پیش به‌ازای حساب تجمیع شده — یک bucket = یک گروه.
// این تست مکانیزم عمومی buildGroups را مستقل از آن محدودیتِ دیتاستِ امروز اثبات می‌کند). ─

describe('runReport — buildGroups با چند ردیف در یک گروه (اثبات عمومی‌بودن مکانیزم)', () => {
  it('وقتی چند ردیف رول‌آپ‌شده یک مقدار گروه‌بندی مشترک دارند، همه در یک گروه می‌آیند و subtotal از خودشان محاسبه می‌شود', async () => {
    // grouping.key = 'name' (نه 'accountId') — دو حساب کد متفاوت، نام یکسان، تا واقعاً
    // بیش از یک ردیف در یک گروه بیفتد؛ چیزی که با «accountId» هرگز رخ نمی‌دهد چون
    // rollupToLevel از پیش هر accountId را یکتا می‌کند.
    const definition: ReportDefinitionShape = { ...GENERAL_LEDGER_DEFINITION, grouping: { key: 'name' } }
    const rows: RawAggregateRow[] = [
      {
        accountId: 'a1',
        code: '1101',
        name: 'صندوق مشترک',
        level: 'MOIN',
        parentId: null,
        nature: 'NONE',
        openingDebit: BigInt(0),
        openingCredit: BigInt(0),
        turnoverDebit: BigInt(1000),
        turnoverCredit: BigInt(0),
      },
      {
        accountId: 'a2',
        code: '1102',
        name: 'صندوق مشترک',
        level: 'MOIN',
        parentId: null,
        nature: 'NONE',
        openingDebit: BigInt(0),
        openingCredit: BigInt(0),
        turnoverDebit: BigInt(2000),
        turnoverCredit: BigInt(0),
      },
    ]
    const result = await runReport(fakeScope(), definition, baseParams({ level: 'MOIN' }), {
      dataset: datasetFrom(rows),
    })

    expect(result.groups).toHaveLength(1)
    const [group] = result.groups
    expect(group.rows).toHaveLength(2)
    expect(group.subtotal!.turnoverDebit).toBe('3000')
    expect(result.footer.turnoverDebit).toBe('3000')
  })
})
