// فاز ۱۹ کارت ۰۷ (سند docs/bazaar/features/inventory-discrepancy.md §۲-۳، §۵ پ۲/پ۷/پ۹):
// ثبت نتیجهٔ بررسی یک ردیف دفتر مغایرت. منطق واقعی در lib/inventory/resolve-discrepancy.ts؛
// این فایل فقط گیت دسترسی (ADMIN+)، اعتبارسنجی zod (discriminated روی kind — همان پنج
// نوعی که resolve-discrepancy.ts تعریف کرده) و نگاشت خطاهای نام‌دار به کد HTTP است.
//
// ⚠️ فقط POST — کارت ۰۵ مالک خواندن (GET فهرست/جزئیات) است، این مسیر write-only می‌ماند.
// ⚠️ مسیر دورهٔ بسته: فقط رد با ۴۰۹ (پ۹ گزینهٔ «رد»، نه گزینهٔ منتخب ۰۴ «انتخاب در لحظه» —
// آن کار کارت ۱۳ است و همین فایل را دوباره صاحب می‌شود، OQ-4 = ج، PACK.md).
//
// 🔴 کارت ۱۱w: چهار هندلر موج ۴ (resolve-wastage/recipe-fix/supplier-freebie/
// unrecorded-purchase.ts) خطاهای نام‌دار خودشان را پرتاب می‌کنند که پیش از این‌جا
// نگاشته نمی‌شدند و بی‌صدا به ۵۰۰ می‌افتادند. به‌جای یک شاخهٔ `instanceof` به‌ازای هر
// کلاس، یک مکانیزم عمومی: `DOMAIN_ERROR_CLASSES` فهرست همهٔ کلاس‌های خطای دامنهٔ این
// چهار فایل است و یک شاخهٔ واحد با `.some(instanceof)` همهٔ آن‌ها را ۴۲۲ می‌کند. هیچ
// کلاس هندلری هنوز از یک پایهٔ مشترک (`ResolutionDomainError`) ارث نمی‌برد (سند کارت:
// «Handler classes do not extend it yet»), پس این فهرست + یک شاخه، دقیقاً همان
// «list of instanceof checks in one place» است که سند کارت صریحاً پذیرفته.
// `UnrecordedPurchaseClosedPeriodError` از این فهرست جداست چون پیام‌اش باید نام دوره
// را با closedPeriodMessage بسازد، نه err.message خام.
//
// منطق نگاشت در `mapResolveError` (پایین) از بدنهٔ POST جدا شد تا بدون NextRequest/
// session واقعی هم تست‌پذیر باشد — تست‌های کارت ۱۱w مستقیم همین تابع را صدا می‌زنند.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { ClosedPeriodError, closedPeriodMessage } from '@/lib/periods/closed-period-guard'
import {
  DiscrepancyAlreadyResolvedError,
  DiscrepancyNotFoundError,
  DiscrepancyResolutionEffectMissingError,
  DiscrepancyResolutionNoteRequiredError,
  resolveDiscrepancy,
  type ResolveDiscrepancyInput,
} from '@/lib/inventory/resolve-discrepancy'
import { WastageUnitCostUnknownError } from '@/lib/inventory/resolve-wastage'
import {
  RecipeFixMissingRecipeError,
  RecipeFixOutputAsInputError,
  RecipeFixRecipeMismatchError,
  RecipeFixTargetProductMissingError,
  RecipeFixUnknownProductError,
} from '@/lib/inventory/resolve-recipe-fix'
import {
  SupplierFreebieInvoiceNotConfirmedError,
  SupplierFreebieInvoiceNotFoundError,
  SupplierFreebieQtyError,
} from '@/lib/inventory/resolve-supplier-freebie'
import {
  UnrecordedPurchaseClosedPeriodError,
  UnrecordedPurchaseInvalidInvoiceDateError,
  UnrecordedPurchaseSupplierNotFoundError,
} from '@/lib/inventory/resolve-unrecorded-purchase'

// پ۲/سند کارت: «توضیح اصلاح اجباری است» — همان پیام adjustmentSubmitSchema در
// app/api/inventory/count/route.ts، برای هر پنج نوع بی‌استثنا.
const noteSchema = z.object({ note: z.string().trim().min(1, 'توضیح اصلاح اجباری است') })

// پ۱۱ (ضایعات): چیزی در payload لازم نیست — مقدار/کالا از خودِ ردیف، بها از میانگین
// موزون (کارت ۰۸). payload عمداً `{}` است، نه حذف‌شده، تا شکل بدنهٔ درخواست یکدست بماند.
const wastageBodySchema = noteSchema.extend({
  kind: z.literal('WASTAGE'),
  payload: z.object({}).strict(),
})

// پ۵ ب: جایگزینی کامل ورودی‌های همان Recipe.
const recipeInaccurateBodySchema = noteSchema.extend({
  kind: z.literal('RECIPE_INACCURATE'),
  payload: z.object({
    recipeId: z.string().trim().min(1),
    inputs: z
      .array(
        z.object({
          productId: z.string().trim().min(1),
          qty: z.int().min(1, 'مقدار ورودی فرمول باید بزرگ‌تر از صفر باشد'),
        }),
      )
      .min(1, 'فرمول باید حداقل یک ورودی داشته باشد'),
  }),
})

// پ۳/OQ-7: اشانتیون تأمین‌کننده — رسید ورودی بهای صفر روی یک فاکتور خرید تأییدشدهٔ
// مشخص (کارت ۱۱w: purchaseInvoiceId اجباری — شرح کامل در resolve-discrepancy.ts).
const supplierFreebieBodySchema = noteSchema.extend({
  kind: z.literal('SUPPLIER_FREEBIE'),
  payload: z.object({
    supplierId: z.string().trim().min(1).nullish(),
    purchaseInvoiceId: z.string().trim().min(1, 'فاکتور خرید باید انتخاب شود'),
  }),
})

// پ۱۲: خرید ثبت‌نشده — فاکتور خرید تازه (تأمین‌کننده، مبلغ؛ مقدار از خودِ ردیف مغایرت).
const unrecordedPurchaseBodySchema = noteSchema.extend({
  kind: z.literal('UNRECORDED_PURCHASE'),
  payload: z.object({
    supplierId: z.string().trim().min(1, 'تأمین‌کننده باید انتخاب شود'),
    amount: z.int().min(1, 'مبلغ فاکتور باید بزرگ‌تر از صفر باشد'),
    invoiceDate: z.string().trim().min(1).nullish(),
  }),
})

// پ۴ الف/OQ-3 الف — فقط مسیر دورهٔ باز.
const purchaseInvoiceErrorBodySchema = noteSchema.extend({
  kind: z.literal('PURCHASE_INVOICE_ERROR'),
  payload: z.object({
    purchaseInvoiceId: z.string().trim().min(1),
    purchaseInvoiceItemId: z.string().trim().min(1),
    correctedQty: z.int().min(0, 'مقدار اصلاح‌شده نمی‌تواند منفی باشد'),
  }),
})

// discriminatedUnion خودش «۴۲۲ برای kind ناشناخته» را تأمین می‌کند — یک kind بیرون از
// این پنج مقدار اصلاً parse نمی‌شود.
const resolveBodySchema = z.discriminatedUnion('kind', [
  wastageBodySchema,
  recipeInaccurateBodySchema,
  supplierFreebieBodySchema,
  unrecordedPurchaseBodySchema,
  purchaseInvoiceErrorBodySchema,
])

// 🔴 کارت ۱۱w — مکانیزم عمومی نگاشت خطای دامنه به ۴۲۲ (کامنت سر فایل). هر پنج کلاس از
// چهار فایل هندلر موج ۴ که پیش از این کارت نگاشته نمی‌شدند؛ افزودن یک کلاس تازه از همان
// فایل‌ها یعنی فقط یک سطر به همین فهرست، نه یک شاخهٔ تازه.
const DOMAIN_ERROR_CLASSES = [
  WastageUnitCostUnknownError,
  RecipeFixMissingRecipeError,
  RecipeFixRecipeMismatchError,
  RecipeFixOutputAsInputError,
  RecipeFixTargetProductMissingError,
  RecipeFixUnknownProductError,
  SupplierFreebieInvoiceNotFoundError,
  SupplierFreebieInvoiceNotConfirmedError,
  SupplierFreebieQtyError,
  UnrecordedPurchaseSupplierNotFoundError,
  UnrecordedPurchaseInvalidInvoiceDateError,
] as const

interface MappedError {
  message: string
  status: number
}

/**
 * نگاشت خطای پرتاب‌شدهٔ `resolveDiscrepancy`/هندلرهای نوع نتیجه به (پیام، کد HTTP) —
 * از بدنهٔ POST جدا تا بدون NextRequest/session واقعی هم مستقیم تست شود (کارت ۱۱w).
 * `null` یعنی خطا شناخته‌شده نیست — صدازننده باید دوباره throw کند (۵۰۰).
 */
export function mapResolveError(err: unknown): MappedError | null {
  if (err instanceof ClosedPeriodError) {
    return { message: closedPeriodMessage(err.jalaliYear, err.quarter, 'نتیجه'), status: 409 }
  }
  if (err instanceof DiscrepancyNotFoundError) return { message: 'مغایرت یافت نشد', status: 404 }
  if (err instanceof DiscrepancyAlreadyResolvedError) return { message: 'این مغایرت قبلاً بررسی شده است', status: 409 }
  if (err instanceof DiscrepancyResolutionNoteRequiredError) return { message: 'توضیح اصلاح اجباری است', status: 422 }
  if (err instanceof DiscrepancyResolutionEffectMissingError) {
    return { message: 'این نوع نتیجه هنوز پیاده‌سازی نشده است', status: 501 }
  }
  // کارت ۱۱: کلاس جدا از ClosedPeriodError عمداً — تاریخ‌گذاری عقب‌افتادهٔ خرید
  // ثبت‌نشده، نه قفل دورهٔ جاری assertPeriodOpen.
  if (err instanceof UnrecordedPurchaseClosedPeriodError) {
    return { message: closedPeriodMessage(err.jalaliYear, err.quarter, 'نتیجه'), status: 422 }
  }
  if (DOMAIN_ERROR_CLASSES.some((ErrorClass) => err instanceof ErrorClass)) {
    return { message: (err as Error).message, status: 422 }
  }
  return null
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = resolveBodySchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  // یک object literal واحد با kind/payload عمومی اینجا TS را از تناظر discriminated
  // union کور می‌کند (kind به union عضوها widen می‌شود، ولی payload هنوز union
  // مرتبط‌شونده با آن نیست) — switch روی data.kind این تناظر را دست‌نخورده نگه می‌دارد،
  // بدون هیچ type assertion.
  const base = { discrepancyId: id, organizationId, actorId: user.id, note: data.note }
  let input: ResolveDiscrepancyInput
  switch (data.kind) {
    case 'WASTAGE':
      input = { ...base, kind: data.kind, payload: data.payload }
      break
    case 'RECIPE_INACCURATE':
      input = { ...base, kind: data.kind, payload: data.payload }
      break
    case 'SUPPLIER_FREEBIE':
      input = { ...base, kind: data.kind, payload: data.payload }
      break
    case 'UNRECORDED_PURCHASE':
      input = { ...base, kind: data.kind, payload: data.payload }
      break
    case 'PURCHASE_INVOICE_ERROR':
      input = { ...base, kind: data.kind, payload: data.payload }
      break
  }

  try {
    const result = await db.$transaction((tx) => resolveDiscrepancy(tx, input))
    return NextResponse.json({ success: true, data: result })
  } catch (err) {
    const mapped = mapResolveError(err)
    if (mapped) return jsonError(mapped.message, mapped.status)
    throw err
  }
}
