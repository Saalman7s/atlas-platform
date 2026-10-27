// فاز ۱۹ کارت ۰۷ (سند docs/bazaar/features/inventory-discrepancy.md §۲-۳، §۵ پ۲/پ۷/پ۹):
// ثبت نتیجهٔ بررسی یک ردیف دفتر مغایرت. منطق واقعی در lib/inventory/resolve-discrepancy.ts؛
// این فایل فقط گیت دسترسی (ADMIN+)، اعتبارسنجی zod (discriminated روی kind — همان پنج
// نوعی که resolve-discrepancy.ts تعریف کرده) و نگاشت خطاهای نام‌دار به کد HTTP است.
//
// ⚠️ فقط POST — کارت ۰۵ مالک خواندن (GET فهرست/جزئیات) است، این مسیر write-only می‌ماند.
//
// 🔴 کارت ۱۳ (OQ-4 = ج، PACK.md): «الان» ممکن است داخل یک دورهٔ CLOSED بیفتد (مثلاً
// بستن زودتر از پایان فصل — شکاف ق۱۲ پک). پیش از صدازدن `resolveDiscrepancy`، این
// فایل با یک خوانش سبک (بدون تراکنش، همان الگوی GET پیش‌نمایش بازگشایی در
// app/api/periods/[id]/reopen/route.ts) دوره‌های سازمان را می‌خواند و با تابع خالص
// `decideResolutionPeriod` (lib/inventory/resolution-period.ts) تعیین می‌کند کدام
// یک از outcome ها برقرار است — انتخاب کاربر (`periodChoice` در بدنهٔ درخواست)
// هرگز پیش‌فرض نمی‌گیرد. «بازگشایی» این فایل را به هیچ API بازگشایی وصل نمی‌کند؛ فقط
// یک پاسخ ساختاریافته برمی‌گرداند تا UI (کارت ۱۵) کاربر را به صفحهٔ دوره بفرستد —
// صفر نوشتن روی AccountingPeriod، صفر صدازدن reopenPeriod (OQ-4 = ج دقیقاً همین را
// می‌خواهد).
//
// 🔴 کارت 13b (۰۴، ۱۴۰۵/۰۸/۰۳ — «در این حالت رد شود»): وقتی کاربر «دورهٔ جاری» را
// انتخاب کرده ولی جدیدترین دورهٔ OPEN هنوز شروع نشده (`open-period-not-started`)،
// اثر دیرتر از «الان» می‌افتاد — این فایل دیگر هرگز چنین effectiveAt ای نمی‌سازد؛
// همین‌جا با ۴۰۹ رد می‌شود، کاربر فقط می‌تواند دورهٔ بسته را بازگشایی کند. شاخهٔ
// متقارن (`open-period-in-past` — دورهٔ قدیمی‌تری بازگشایی شده درحالی‌که دورهٔ
// بعدی‌اش هنوز CLOSED مانده) طبق `checkReopenPreconditions` رخ‌دادنی است؛ تاریخ آن
// تصمیم‌گیری نشده (گزارش کارت 13b، پرسش باز برای ۰۴) — همین‌جا هم فقط ۴۰۹ نام‌دار
// برمی‌گردد، هیچ effectiveAt ای ساخته نمی‌شود و `resolveDiscrepancy` هرگز صدا زده
// نمی‌شود. `current-period` از این‌جا به بعد همیشه با `now` واقعی است، هرگز با یک
// تاریخ دیگر.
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
import { DiscrepancyResolutionKindNotAllowedError, resolutionKindNotAllowedMessage } from '@/lib/inventory/allowed-resolution-kinds'
import {
  decideResolutionPeriod,
  openPeriodInPastMessage,
  openPeriodNotStartedMessage,
  type ResolutionPeriodChoice,
  type ResolutionPeriodInfo,
} from '@/lib/inventory/resolution-period'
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
import {
  PurchaseInvoiceErrorDiscountExceedsAmountError,
  PurchaseInvoiceErrorInvoiceNotFoundError,
  PurchaseInvoiceErrorItemNotFoundError,
  PurchaseInvoiceErrorNotConfirmedError,
} from '@/lib/inventory/resolve-invoice-error'

// پ۲/سند کارت: «توضیح اصلاح اجباری است» — همان پیام adjustmentSubmitSchema در
// app/api/inventory/count/route.ts، برای هر پنج نوع بی‌استثنا.
//
// کارت ۱۳/OQ-4 = ج: `periodChoice` اختیاری در بدنه — فقط وقتی «الان» داخل یک دورهٔ
// CLOSED بیفتد لازم می‌شود (پایین‌تر، پیش از فراخوانی resolveDiscrepancy)؛ نبودش در
// حالت عادی (دورهٔ باز) خطا نیست. هر پنج نوع نتیجه از همین noteSchema extend می‌کنند،
// پس این فیلد بدون تکرار روی همهٔ آن‌ها هم اثر می‌کند.
const noteSchema = z.object({
  note: z.string().trim().min(1, 'توضیح اصلاح اجباری است'),
  periodChoice: z.enum(['CURRENT_PERIOD', 'REOPEN']).nullish(),
})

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
    correctedUnitPrice: z.int().min(0).nullish(),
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
  // کارت 22c (تصمیم ۳): نوع نتیجه با جهت این ردیف (کسری/مازاد/کسری تولید) نمی‌خواند.
  if (err instanceof DiscrepancyResolutionKindNotAllowedError) {
    return { message: resolutionKindNotAllowedMessage({ source: err.source, qty: err.qty }), status: 422 }
  }
  if (err instanceof DiscrepancyResolutionEffectMissingError) {
    return { message: 'این نوع نتیجه هنوز پیاده‌سازی نشده است', status: 501 }
  }
  // کارت ۱۱: کلاس جدا از ClosedPeriodError عمداً — تاریخ‌گذاری عقب‌افتادهٔ خرید
  // ثبت‌نشده، نه قفل دورهٔ جاری assertPeriodOpen.
  if (err instanceof UnrecordedPurchaseClosedPeriodError) {
    return { message: closedPeriodMessage(err.jalaliYear, err.quarter, 'نتیجه'), status: 422 }
  }
  // کارت ۱۲: خطاهای فاکتور خرید با نگاشت‌های مخصوص.
  if (err instanceof PurchaseInvoiceErrorInvoiceNotFoundError) {
    return { message: (err as Error).message, status: 404 }
  }
  if (err instanceof PurchaseInvoiceErrorItemNotFoundError) {
    return { message: (err as Error).message, status: 404 }
  }
  if (err instanceof PurchaseInvoiceErrorNotConfirmedError) {
    return { message: (err as Error).message, status: 409 }
  }
  if (err instanceof PurchaseInvoiceErrorDiscountExceedsAmountError) {
    return { message: (err as Error).message, status: 422 }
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

  // کارت ۱۳/OQ-4 = ج: خوانش سبک، بدون تراکنش — همان الگوی GET پیش‌نمایش بازگشایی
  // (app/api/periods/[id]/reopen/route.ts). «الان» یک‌بار این‌جا گرفته می‌شود؛ خودِ
  // resolveDiscrepancy دوباره «الان» واقعی خودش را برای assertPeriodOpen می‌گیرد
  // (کامنت سر فایل) — این دو مقدار فقط در پنجرهٔ کوتاه بین این خوانش و شروع تراکنش
  // می‌توانند فرق کنند، همان پنجره‌ای که مسیر بازگشایی هم با همین الگو می‌پذیرد.
  const periods = await db.accountingPeriod.findMany({
    where: { organizationId },
    select: { id: true, status: true, jalaliYear: true, quarter: true, startDate: true, endDate: true },
  })
  const periodOutcome = decideResolutionPeriod(new Date(), periods, data.periodChoice as ResolutionPeriodChoice | null | undefined)

  const periodSummary = (p: ResolutionPeriodInfo) => ({ id: p.id, jalaliYear: p.jalaliYear, quarter: p.quarter })

  if (periodOutcome.kind === 'choice-required') {
    return NextResponse.json(
      {
        success: false,
        error: 'این مغایرت در یک دورهٔ بسته ثبت می‌شود؛ باید بین «دورهٔ جاری» یا «بازگشایی همان دوره» انتخاب کنید',
        periodChoice: { action: 'CHOICE_REQUIRED', naturalPeriod: periodSummary(periodOutcome.naturalPeriod) },
      },
      { status: 422 },
    )
  }

  if (periodOutcome.kind === 'reopen-required') {
    return NextResponse.json(
      {
        success: false,
        error: `${closedPeriodMessage(periodOutcome.naturalPeriod.jalaliYear, periodOutcome.naturalPeriod.quarter, 'نتیجه')} — برای ادامه با همین انتخاب، آن دوره را بازگشایی کنید`,
        periodChoice: { action: 'REOPEN_REQUIRED', naturalPeriod: periodSummary(periodOutcome.naturalPeriod) },
      },
      { status: 409 },
    )
  }

  if (periodOutcome.kind === 'no-open-period') {
    return NextResponse.json(
      {
        success: false,
        error: 'دورهٔ باز دیگری برای ثبت در «دورهٔ جاری» وجود ندارد؛ یا دورهٔ بسته را بازگشایی کنید یا یک دورهٔ تازه بسازید',
        periodChoice: { action: 'NO_OPEN_PERIOD', naturalPeriod: periodSummary(periodOutcome.naturalPeriod) },
      },
      { status: 409 },
    )
  }

  // کارت 13b (۰۴ ۱۴۰۵/۰۸/۰۳ — «در این حالت رد شود»): جدیدترین دورهٔ OPEN هنوز شروع
  // نشده — اثر دیرتر از «الان» می‌افتاد. هیچ effectiveAt ای ساخته نمی‌شود؛ تنها راه
  // کاربر بازگشایی دورهٔ بستهٔ طبیعی است.
  if (periodOutcome.kind === 'open-period-not-started') {
    return NextResponse.json(
      {
        success: false,
        error: openPeriodNotStartedMessage(periodOutcome.naturalPeriod, periodOutcome.targetPeriod),
        periodChoice: {
          action: 'OPEN_PERIOD_NOT_STARTED',
          naturalPeriod: periodSummary(periodOutcome.naturalPeriod),
          targetPeriod: periodSummary(periodOutcome.targetPeriod),
        },
      },
      { status: 409 },
    )
  }

  // کارت 13c (۰۴، ۱۴۰۵/۰۸/۰۳ — «رد شود»): جدیدترین دورهٔ OPEN پیش از «الان» تمام
  // شده — دورهٔ قدیمی‌تری بازگشایی شده درحالی‌که دورهٔ بعدی‌اش هنوز CLOSED مانده
  // (`checkReopenPreconditions` این را فقط `warn` می‌کند، رد نمی‌کند — رخ‌دادنی است).
  // هیچ effectiveAt ای ساخته نمی‌شود؛ تنها راه کاربر بازگشایی دورهٔ بستهٔ طبیعی است.
  if (periodOutcome.kind === 'open-period-in-past') {
    return NextResponse.json(
      {
        success: false,
        error: openPeriodInPastMessage(periodOutcome.naturalPeriod, periodOutcome.targetPeriod),
        periodChoice: {
          action: 'OPEN_PERIOD_IN_PAST',
          naturalPeriod: periodSummary(periodOutcome.naturalPeriod),
          targetPeriod: periodSummary(periodOutcome.targetPeriod),
        },
      },
      { status: 409 },
    )
  }

  // periodOutcome.kind === 'current-period' از این‌جا به بعد — همیشه با effectiveAt
  // = «الان» واقعی (کارت 13b هرگز clamp نمی‌کند؛ outcome های دیگر بالاتر رد شده‌اند).
  const note = data.note

  // یک object literal واحد با kind/payload عمومی اینجا TS را از تناظر discriminated
  // union کور می‌کند (kind به union عضوها widen می‌شود، ولی payload هنوز union
  // مرتبط‌شونده با آن نیست) — switch روی data.kind این تناظر را دست‌نخورده نگه می‌دارد،
  // بدون هیچ type assertion.
  const base = { discrepancyId: id, organizationId, actorId: user.id, note }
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
