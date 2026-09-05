// فاز ۱۷ گام ۳ — ساخت ردیف‌های ورودی یک سند تولید با اسنپ‌شات بها.
//
// چرا جدا از route: همین منطق در سه جا لازم است — ثبت سند، ویرایش سند، و **تأیید**
// سند (که بها را در «لحظهٔ مصرف» دوباره اسنپ‌شات می‌گیرد). سه کپی یعنی روزی یکی از
// آن‌ها `?? purchasePrice` را جا می‌اندازد و بهای همان تولید بی‌صدا صفر می‌شود.
import type { Prisma } from '@prisma/bazaar-client'
import {
  computeShortage,
  productionInputAmount,
} from '@/lib/production/compute-production-cost'
import { resolveCostBasis } from '@/lib/pricing/pricing-settings'

type Tx = Prisma.TransactionClient

export interface ProductionInputRequest {
  productId: string
  qty: number
}

export interface BuiltProductionInput {
  productId: string
  qty: number
  unitCost: number
  amount: number
  stockQtyAtProduction: number | null
  shortageQty: number
}

export interface BuildInputsResult {
  rows: BuiltProductionInput[]
  /** کالاهایی که موجودی سیستمی‌شان کفاف مصرف را نداد — برای هشدار فارسی به کاربر */
  shortages: Array<{ productId: string; name: string; qty: number; stockQty: number; shortageQty: number }>
  /**
   * کالاهایی که هیچ بهای شناخته‌شده‌ای ندارند (نه `currentUnitCost` نه `purchasePrice`).
   * بلاک نمی‌کنند، ولی باید دیده شوند: ورودی با بهای صفر یعنی بهای تمام‌شدهٔ خروجی
   * کمتر از واقعیت درمی‌آید و بعداً سود بیش از حد نشان می‌دهد.
   */
  zeroCostInputs: Array<{ productId: string; name: string }>
}

/**
 * ⚠️ `trackInventory: false` یعنی موجودی برای این کالا معنا ندارد — `stockQty` آن
 * `null` می‌ماند و `computeShortage` هم صفر می‌دهد. این با «موجودی صفر» یکی نیست.
 *
 * ⚠️ `unitCost` اسنپ‌شات است، نه ارجاع زنده: اگر فردا قیمت خرید همان کالا عوض شود،
 * بهای این تولید نباید عقب‌گرد کند.
 */
export async function buildProductionInputs(
  tx: Tx,
  params: { organizationId: string; inputs: ProductionInputRequest[] },
): Promise<BuildInputsResult> {
  const { organizationId, inputs } = params
  if (inputs.length === 0) return { rows: [], shortages: [], zeroCostInputs: [] }

  const productIds = [...new Set(inputs.map((i) => i.productId))]
  const products = await tx.product.findMany({
    where: { id: { in: productIds }, organizationId },
    select: {
      id: true,
      name: true,
      currentUnitCost: true,
      purchasePrice: true,
      trackInventory: true,
      stockQty: true,
    },
  })
  if (products.length !== productIds.length) throw new ProductionInputError('PRODUCT_NOT_FOUND')

  const byId = new Map(products.map((p) => [p.id, p]))

  const rows: BuiltProductionInput[] = []
  const shortages: BuildInputsResult['shortages'] = []
  const zeroCostInputs: BuildInputsResult['zeroCostInputs'] = []

  for (const input of inputs) {
    const product = byId.get(input.productId)!
    const unitCost = resolveCostBasis(product) ?? 0
    if (unitCost <= 0) zeroCostInputs.push({ productId: product.id, name: product.name })

    const stockQty = product.trackInventory ? (product.stockQty ?? 0) : null
    const shortageQty = computeShortage(input.qty, stockQty)
    if (shortageQty > 0 && stockQty !== null) {
      shortages.push({
        productId: product.id,
        name: product.name,
        qty: input.qty,
        stockQty,
        shortageQty,
      })
    }

    rows.push({
      productId: input.productId,
      qty: input.qty,
      unitCost,
      amount: productionInputAmount(input.qty, unitCost),
      stockQtyAtProduction: stockQty,
      shortageQty,
    })
  }

  return { rows, shortages, zeroCostInputs }
}

export class ProductionInputError extends Error {}

/**
 * هشدارهای فارسی — **بلاک نمی‌کنند**.
 *
 * تصمیم سعید: «ورودی کافی اگر نبود، امکان تولید باشد ولی یک تسک ایجاد کند که بررسی
 * بشه چرا نبوده.» سازگار با تصمیم تثبیت‌شدهٔ بازار که فروش هم به‌خاطر موجودی بلاک
 * نمی‌شود. دادهٔ خامش روی `ProductionInput.shortageQty` ثبت می‌شود؛ جریان **بررسی و
 * دسته‌بندی علت** (اشتباه فاکتور / فرمول نادقیق / اشانتیون) فاز ۱۹ است.
 */
export function buildWarnings(result: BuildInputsResult): string[] {
  const warnings: string[] = []
  for (const s of result.shortages) {
    warnings.push(
      `موجودی «${s.name}» کافی نبود — مصرف ${s.qty.toLocaleString('fa-IR')}، ` +
        `موجودی سیستمی ${s.stockQty.toLocaleString('fa-IR')}، کسری ${s.shortageQty.toLocaleString('fa-IR')}. ` +
        'تولید ثبت شد و کسری روی سند ذخیره شده تا بعداً بررسی شود.',
    )
  }
  for (const z of result.zeroCostInputs) {
    warnings.push(
      `«${z.name}» هیچ بهای تمام‌شدهٔ شناخته‌شده‌ای ندارد و با بهای صفر وارد محاسبه شد — ` +
        'بهای تمام‌شدهٔ خروجی کمتر از واقعیت خواهد بود.',
    )
  }
  return warnings
}
