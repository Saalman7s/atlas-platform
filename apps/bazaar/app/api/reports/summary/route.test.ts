// کارت ۲۴c (docs/bazaar/tasks/phase-19/cards/24c.md): «مرجوعی مجاز شود» — مرجوعی قلم
// بی‌تأمین‌کننده (کارت ۲۴b) باید انجام شود، ولی در تفکیک تأمین‌کنندهٔ این گزارش (بند ۵)
// شرکت نکند، نه در فروش و نه در مرجوعی. تابع خالص `buildSupplierBreakdown` مستقیم
// امتحان می‌شود — همان الگوی تست `mapResolveError` در
// app/api/inventory/discrepancies/[id]/resolve/route.test.ts، بدون mock روی Prisma/session.
import { describe, expect, it } from 'vitest'
import { buildSupplierBreakdown, type SupplierBreakdownLineItem } from './route'

describe('buildSupplierBreakdown (فاز ۱۹ کارت ۲۴c)', () => {
  it('مرجوعی قلم بی‌تأمین‌کننده + قلم تأمین‌کننده‌دار — تفکیک فقط به‌ازای تأمین‌کننده‌دار تکان می‌خورد', () => {
    const supplierNameById = new Map([['s1', 'تأمین‌کنندهٔ یک']])

    const invoiceItems: SupplierBreakdownLineItem[] = [
      // قلم کالای خود فروشگاه (کارت ۲۴b) — بی‌تأمین‌کننده
      { supplierId: null, qty: 1, lineTotal: 150_000, discountAmount: 0, purchaseUnitCost: 80_000 },
      // قلم تأمین‌کننده‌دار
      { supplierId: 's1', qty: 2, lineTotal: 200_000, discountAmount: 20_000, purchaseUnitCost: 60_000 },
    ]

    // مرجوعی هر دو قلم — یک واحد از هر کدام (کارت ۲۴c: مرجوعی قلم بی‌تأمین‌کننده هم مجاز است)
    const returnItems: SupplierBreakdownLineItem[] = [
      { supplierId: null, qty: 1, lineTotal: 150_000, discountAmount: 0, purchaseUnitCost: 80_000 },
      { supplierId: 's1', qty: 1, lineTotal: 100_000, discountAmount: 10_000, purchaseUnitCost: 60_000 },
    ]

    const beforeReturn = buildSupplierBreakdown(invoiceItems, [], supplierNameById)
    const afterReturn = buildSupplierBreakdown(invoiceItems, returnItems, supplierNameById)

    // فقط یک سطر — s1؛ هیچ سطری برای null ساخته نمی‌شود، نه در فروش، نه در مرجوعی
    expect(beforeReturn).toHaveLength(1)
    expect(afterReturn).toHaveLength(1)
    expect(afterReturn[0].supplierId).toBe('s1')

    // totalAmount از مرجوعی تکان نمی‌خورد (این تابع آن را نت نمی‌کند، فقط grossProfit)
    expect(afterReturn[0].totalAmount).toBe(beforeReturn[0].totalAmount)

    // grossProfit s1 دقیقاً به‌اندازهٔ سود همان یک واحد مرجوعی‌شده کم شده: 100,000 - 10,000 - 60,000 = 30,000
    expect(beforeReturn[0].grossProfit - afterReturn[0].grossProfit).toBe(30_000)
  })

  it('بدون هیچ قلم تأمین‌کننده‌داری — تفکیک خالی می‌ماند (نه خطا، نه سطر null)', () => {
    const supplierNameById = new Map<string, string>()
    const invoiceItems: SupplierBreakdownLineItem[] = [
      { supplierId: null, qty: 3, lineTotal: 90_000, discountAmount: 0, purchaseUnitCost: 20_000 },
    ]
    const returnItems: SupplierBreakdownLineItem[] = [
      { supplierId: null, qty: 1, lineTotal: 30_000, discountAmount: 0, purchaseUnitCost: 20_000 },
    ]
    expect(buildSupplierBreakdown(invoiceItems, returnItems, supplierNameById)).toEqual([])
  })
})
