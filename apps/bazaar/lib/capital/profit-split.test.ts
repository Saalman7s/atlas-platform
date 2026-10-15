import { describe, expect, it } from 'vitest'
import { NoActiveStakeholdersError, splitPeriodProfit, type StakeholderShareInput } from './profit-split'

const day = (n: number) => new Date(Date.UTC(2026, 0, 1 + n))

function partner(id: string, managementSharePercent: number, createdAt = day(0)): StakeholderShareInput {
  return { id, createdAt, kind: 'PARTNER', managementSharePercent }
}
function investor(id: string, createdAt = day(0)): StakeholderShareInput {
  return { id, createdAt, kind: 'INVESTOR', managementSharePercent: 0 }
}

describe('splitPeriodProfit', () => {
  it('سود — Σ سهم‌های نهایی دقیقاً برابر netProfit است، حتی برای مبلغ فرد (تلهٔ ۶-۳)', () => {
    // دو شریک ۳۰٪/۳۰٪ مدیریت، یک سرمایه‌گذار؛ سهم سرمایه = ۴۰٪ ⟹ Σ = ۱۰۰٪ ✓
    const stakeholders = [partner('p1', 30), partner('p2', 30), investor('inv')]
    const weightedCapital = new Map([
      ['p1', 1_000],
      ['p2', 1_000],
      ['inv', 2_000],
    ])
    const result = splitPeriodProfit({
      netProfit: 1_000_001,
      capitalSharePercent: 40,
      lossBearing: 'CAPITAL_ONLY',
      featureCapital: true,
      stakeholders,
      weightedCapital,
      capitalBalanceAtEndDate: new Map(),
    })
    const total = result.reduce((sum, r) => sum + r.total, 0)
    expect(total).toBe(1_000_001)
    // سرمایه‌گذار هیچ‌وقت سهم مدیریت نمی‌گیرد
    expect(result.find((r) => r.stakeholderId === 'inv')!.managementAmount).toBe(0)
  })

  it('سود — سهم مدیریت هر شریک دقیقاً netProfit × درصد ÷ ۱۰۰ است (با گرد کردن مانده‌دار)', () => {
    const stakeholders = [partner('p1', 60)]
    const result = splitPeriodProfit({
      netProfit: 1_000_000,
      capitalSharePercent: 40,
      lossBearing: 'CAPITAL_ONLY',
      featureCapital: true,
      stakeholders,
      weightedCapital: new Map([['p1', 100]]),
      capitalBalanceAtEndDate: new Map(),
    })
    const p1 = result.find((r) => r.stakeholderId === 'p1')!
    expect(p1.managementAmount).toBe(600_000)
    expect(p1.capitalAmount).toBe(400_000) // تنها عضو، کل استخر سرمایه را می‌برد
    expect(p1.total).toBe(1_000_000)
  })

  it('زیان CAPITAL_ONLY — سهم مدیریت صفر برای همه، کل زیان با وزن سرمایه (منفی)', () => {
    const stakeholders = [partner('p1', 30), partner('p2', 30), investor('inv')]
    const weightedCapital = new Map([
      ['p1', 1],
      ['p2', 1],
      ['inv', 2],
    ])
    const result = splitPeriodProfit({
      netProfit: -400,
      capitalSharePercent: 40,
      lossBearing: 'CAPITAL_ONLY',
      featureCapital: true,
      stakeholders,
      weightedCapital,
      capitalBalanceAtEndDate: new Map(),
    })
    for (const r of result) expect(r.managementAmount).toBe(0)
    const total = result.reduce((sum, r) => sum + r.total, 0)
    expect(total).toBe(-400)
    // وزن سرمایه inv دو برابر هرکدام از شرکا — زیانش هم باید دو برابر باشد
    const p1 = result.find((r) => r.stakeholderId === 'p1')!
    const inv = result.find((r) => r.stakeholderId === 'inv')!
    expect(inv.capitalAmount).toBe(p1.capitalAmount * 2)
    expect(p1.total).toBeLessThan(0)
  })

  it('زیان SAME_AS_PROFIT — با همان الگوی ۳۰/۳۰/۴۰ یک سود تقسیم می‌شود، فقط با علامت منفی', () => {
    const stakeholders = [partner('p1', 30), partner('p2', 30), investor('inv')]
    const weightedCapital = new Map([
      ['p1', 1],
      ['p2', 1],
      ['inv', 1],
    ])
    const loss = splitPeriodProfit({
      netProfit: -1_000,
      capitalSharePercent: 40,
      lossBearing: 'SAME_AS_PROFIT',
      featureCapital: true,
      stakeholders,
      weightedCapital,
      capitalBalanceAtEndDate: new Map(),
    })
    const profit = splitPeriodProfit({
      netProfit: 1_000,
      capitalSharePercent: 40,
      lossBearing: 'SAME_AS_PROFIT',
      featureCapital: true,
      stakeholders,
      weightedCapital,
      capitalBalanceAtEndDate: new Map(),
    })
    for (const r of loss) {
      const mirrored = profit.find((p) => p.stakeholderId === r.stakeholderId)!
      // `-0 === 0` ریاضی درست است ولی Object.is نه — نرمال‌سازی برای سرمایه‌گذار (مدیریت
      // همیشه ۰) که وگرنه `-0` در برابر `0` تست را رد می‌کند.
      expect(r.total).toBe(-mirrored.total || 0)
      expect(r.managementAmount).toBe(-mirrored.managementAmount || 0)
    }
    expect(loss.reduce((sum, r) => sum + r.total, 0)).toBe(-1_000)
  })

  it('جبران زیان انباشته — سهم این دوره اول حفره را پر می‌کند (ق۹ · BRIEF ت۱۰)', () => {
    const stakeholders = [investor('inv')]
    const result = splitPeriodProfit({
      netProfit: 100,
      capitalSharePercent: 100,
      lossBearing: 'CAPITAL_ONLY',
      featureCapital: true,
      stakeholders,
      weightedCapital: new Map([['inv', 1]]),
      capitalBalanceAtEndDate: new Map([['inv', -40]]), // ۴۰ تومان در منفی
    })
    const inv = result[0]!
    expect(inv.total).toBe(100)
    expect(inv.lossRecoveryAmount).toBe(40)
    expect(inv.total - inv.lossRecoveryAmount).toBe(60) // پرداختی مشتق، نه ذخیره‌شده
  })

  it('جبران زیان انباشته — سهم کمتر از حفره است، همه صرف جبران می‌شود و پرداختی صفر', () => {
    const stakeholders = [investor('inv')]
    const result = splitPeriodProfit({
      netProfit: 30,
      capitalSharePercent: 100,
      lossBearing: 'CAPITAL_ONLY',
      featureCapital: true,
      stakeholders,
      weightedCapital: new Map([['inv', 1]]),
      capitalBalanceAtEndDate: new Map([['inv', -40]]),
    })
    const inv = result[0]!
    expect(inv.lossRecoveryAmount).toBe(inv.total)
    expect(inv.total - inv.lossRecoveryAmount).toBe(0)
  })

  it('مانده‌ی مثبت ⟹ بدون جبران زیان، کل سهم پرداختی است', () => {
    const stakeholders = [investor('inv')]
    const result = splitPeriodProfit({
      netProfit: 100,
      capitalSharePercent: 100,
      lossBearing: 'CAPITAL_ONLY',
      featureCapital: true,
      stakeholders,
      weightedCapital: new Map([['inv', 1]]),
      capitalBalanceAtEndDate: new Map([['inv', 500]]),
    })
    expect(result[0]!.lossRecoveryAmount).toBe(0)
  })

  it('ق۱۲ — featureCapital روشن و هیچ ذی‌نفع فعالی نیست ⟹ خطا', () => {
    expect(() =>
      splitPeriodProfit({
        netProfit: 1_000,
        capitalSharePercent: 40,
        lossBearing: 'CAPITAL_ONLY',
        featureCapital: true,
        stakeholders: [],
        weightedCapital: new Map(),
        capitalBalanceAtEndDate: new Map(),
      }),
    ).toThrow(NoActiveStakeholdersError)
  })

  it('ق۱۲ — featureCapital خاموش و هیچ ذی‌نفع فعالی نیست ⟹ ساکت، [] برمی‌گردد', () => {
    const result = splitPeriodProfit({
      netProfit: 1_000,
      capitalSharePercent: 40,
      lossBearing: 'CAPITAL_ONLY',
      featureCapital: false,
      stakeholders: [],
      weightedCapital: new Map(),
      capitalBalanceAtEndDate: new Map(),
    })
    expect(result).toEqual([])
  })

  it('INVESTOR با managementSharePercent ناصفر — دادهٔ فاسد، خطا می‌دهد نه این‌که نادیده گرفته شود', () => {
    const stakeholders = [{ id: 'bad', createdAt: day(0), kind: 'INVESTOR' as const, managementSharePercent: 10 }]
    expect(() =>
      splitPeriodProfit({
        netProfit: 100,
        capitalSharePercent: 100,
        lossBearing: 'CAPITAL_ONLY',
        featureCapital: true,
        stakeholders,
        weightedCapital: new Map([['bad', 1]]),
        capitalBalanceAtEndDate: new Map(),
      }),
    ).toThrow()
  })

  it('وزن سرمایهٔ منفی (ذی‌نفعی که در حفره مانده) هیچ‌وقت موجب خطا یا سهم منفیِ استخر نمی‌شود', () => {
    const stakeholders = [partner('p1', 0), partner('p2', 0)]
    const result = splitPeriodProfit({
      netProfit: 1_000,
      capitalSharePercent: 100, // کل سود مستقیم استخر سرمایه است — تست را از ۰ بودن استخر مستقل می‌کند
      lossBearing: 'CAPITAL_ONLY',
      featureCapital: true,
      stakeholders,
      weightedCapital: new Map([
        ['p1', -500], // وزن منفی — در تئوری امکان دارد، allocate.ts رویش خطا می‌دهد
        ['p2', 100],
      ]),
      capitalBalanceAtEndDate: new Map(),
    })
    const p1 = result.find((r) => r.stakeholderId === 'p1')!
    const p2 = result.find((r) => r.stakeholderId === 'p2')!
    expect(p1.capitalAmount).toBe(0) // وزن منفی به صفر محدود می‌شود، نه سهم منفی از استخر
    expect(p2.capitalAmount).toBe(1_000) // کل استخر به تنها وزن مثبت می‌رسد
  })

  it('ترتیب ورودی نامرتب هم به نتیجهٔ قطعی می‌رسد — تابع خودش به createdAt سپس id مرتب می‌کند', () => {
    const unordered = [partner('p2', 50, day(1)), partner('p1', 50, day(0))]
    const ordered = [partner('p1', 50, day(0)), partner('p2', 50, day(1))]
    const weightedCapital = new Map([
      ['p1', 1],
      ['p2', 1],
    ])
    const a = splitPeriodProfit({
      netProfit: 101,
      capitalSharePercent: 0,
      lossBearing: 'CAPITAL_ONLY',
      featureCapital: true,
      stakeholders: unordered,
      weightedCapital,
      capitalBalanceAtEndDate: new Map(),
    })
    const b = splitPeriodProfit({
      netProfit: 101,
      capitalSharePercent: 0,
      lossBearing: 'CAPITAL_ONLY',
      featureCapital: true,
      stakeholders: ordered,
      weightedCapital,
      capitalBalanceAtEndDate: new Map(),
    })
    const byId = (xs: typeof a) => [...xs].sort((x, y) => (x.stakeholderId < y.stakeholderId ? -1 : 1))
    expect(byId(a)).toEqual(byId(b))
  })
})
