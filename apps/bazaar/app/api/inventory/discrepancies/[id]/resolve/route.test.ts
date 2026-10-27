// معیار پذیرش کارت ۱۱w (docs/bazaar/tasks/phase-19/cards/11w.md، بند ۴/۵): «یک خطای
// دامنه که در route.ts به ۴۲۲ نگاشته می‌شود» — بدون NextRequest/session واقعی (این
// مسیر هیچ pattern موجودی برای mock کردن requireSession/NextAuth در این مخزن ندارد،
// grep پیش از نوشتن تست)، مستقیم تابع نگاشت صادرشدهٔ `mapResolveError` سنجیده می‌شود.
//
// هیچ mock روی Prisma لازم نیست — این فایل هیچ دیتابیسی لمس نمی‌کند، فقط instanceof
// روی کلاس‌های خطای واقعی هر پنج فایل (resolve-discrepancy.ts + چهار هندلر موج ۴).
import { describe, expect, it } from 'vitest'
import { ClosedPeriodError } from '@/lib/periods/closed-period-guard'
import { DiscrepancyResolutionKindNotAllowedError } from '@/lib/inventory/allowed-resolution-kinds'
import {
  DiscrepancyAlreadyResolvedError,
  DiscrepancyNotFoundError,
  DiscrepancyResolutionEffectMissingError,
  DiscrepancyResolutionNoteRequiredError,
} from '@/lib/inventory/resolve-discrepancy'
import { WastageUnitCostUnknownError } from '@/lib/inventory/resolve-wastage'
import { RecipeFixOutputAsInputError } from '@/lib/inventory/resolve-recipe-fix'
import { SupplierFreebieQtyError } from '@/lib/inventory/resolve-supplier-freebie'
import { UnrecordedPurchaseClosedPeriodError, UnrecordedPurchaseSupplierNotFoundError } from '@/lib/inventory/resolve-unrecorded-purchase'
import {
  PurchaseInvoiceErrorDiscountExceedsAmountError,
  PurchaseInvoiceErrorInvoiceNotFoundError,
  PurchaseInvoiceErrorItemNotFoundError,
  PurchaseInvoiceErrorNotConfirmedError,
} from '@/lib/inventory/resolve-invoice-error'
import { mapResolveError } from './route'

describe('mapResolveError (فاز ۱۹ کارت ۱۱w)', () => {
  it('ClosedPeriodError ⟹ ۴۰۹ با نام دوره', () => {
    const mapped = mapResolveError(new ClosedPeriodError(1405, 2))
    expect(mapped?.status).toBe(409)
    expect(mapped?.message).toContain('۱۴۰۵')
  })

  it('DiscrepancyAlreadyResolvedError ⟹ ۴۰۹', () => {
    expect(mapResolveError(new DiscrepancyAlreadyResolvedError('x'))?.status).toBe(409)
  })

  it('DiscrepancyNotFoundError ⟹ ۴۰۴', () => {
    expect(mapResolveError(new DiscrepancyNotFoundError('x'))?.status).toBe(404)
  })

  it('DiscrepancyResolutionNoteRequiredError ⟹ ۴۲۲', () => {
    expect(mapResolveError(new DiscrepancyResolutionNoteRequiredError())?.status).toBe(422)
  })

  it('DiscrepancyResolutionEffectMissingError ⟹ ۵۰۱', () => {
    expect(mapResolveError(new DiscrepancyResolutionEffectMissingError('WASTAGE'))?.status).toBe(501)
  })

  it('DiscrepancyResolutionKindNotAllowedError ⟹ ۴۲۲ با نام جهت (کارت 22c تصمیم ۳)', () => {
    const mapped = mapResolveError(new DiscrepancyResolutionKindNotAllowedError('SUPPLIER_FREEBIE', 'STOCK_COUNT', 3))
    expect(mapped?.status).toBe(422)
    expect(mapped?.message).toContain('کسری')
  })

  it('UnrecordedPurchaseClosedPeriodError ⟹ ۴۲۲ (نه ۴۰۹) با نام دوره', () => {
    const mapped = mapResolveError(new UnrecordedPurchaseClosedPeriodError(1405, 3))
    expect(mapped?.status).toBe(422)
    expect(mapped?.message).toContain('۱۴۰۵')
  })

  it('خطاهای دامنهٔ هر چهار هندلر موج ۴ ⟹ ۴۲۲ (مکانیزم عمومی، نه شاخهٔ یک‌به‌یک)', () => {
    expect(mapResolveError(new WastageUnitCostUnknownError('p1'))?.status).toBe(422)
    expect(mapResolveError(new RecipeFixOutputAsInputError())?.status).toBe(422)
    expect(mapResolveError(new SupplierFreebieQtyError())?.status).toBe(422)
    expect(mapResolveError(new UnrecordedPurchaseSupplierNotFoundError('s1'))?.status).toBe(422)
  })

  it('PurchaseInvoiceErrorInvoiceNotFoundError ⟹ ۴۰۴', () => {
    expect(mapResolveError(new PurchaseInvoiceErrorInvoiceNotFoundError('inv1'))?.status).toBe(404)
  })

  it('PurchaseInvoiceErrorItemNotFoundError ⟹ ۴۰۴', () => {
    expect(mapResolveError(new PurchaseInvoiceErrorItemNotFoundError('item1'))?.status).toBe(404)
  })

  it('PurchaseInvoiceErrorNotConfirmedError ⟹ ۴۰۹', () => {
    expect(mapResolveError(new PurchaseInvoiceErrorNotConfirmedError('inv1'))?.status).toBe(409)
  })

  it('PurchaseInvoiceErrorDiscountExceedsAmountError ⟹ ۴۲۲', () => {
    expect(mapResolveError(new PurchaseInvoiceErrorDiscountExceedsAmountError('item1'))?.status).toBe(422)
  })

  it('خطای ناشناخته ⟹ null (صدازننده باید دوباره throw کند، ۵۰۰)', () => {
    expect(mapResolveError(new Error('یک خطای غیرمنتظره'))).toBeNull()
  })
})
