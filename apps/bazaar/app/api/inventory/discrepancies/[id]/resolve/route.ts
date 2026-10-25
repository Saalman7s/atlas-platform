// فاز ۱۹ کارت ۰۷ (سند docs/bazaar/features/inventory-discrepancy.md §۲-۳، §۵ پ۲/پ۷/پ۹):
// ثبت نتیجهٔ بررسی یک ردیف دفتر مغایرت. منطق واقعی در lib/inventory/resolve-discrepancy.ts؛
// این فایل فقط گیت دسترسی (ADMIN+)، اعتبارسنجی zod (discriminated روی kind — همان پنج
// نوعی که resolve-discrepancy.ts تعریف کرده) و نگاشت خطاهای نام‌دار به کد HTTP است.
//
// ⚠️ فقط POST — کارت ۰۵ مالک خواندن (GET فهرست/جزئیات) است، این مسیر write-only می‌ماند.
// ⚠️ مسیر دورهٔ بسته: فقط رد با ۴۰۹ (پ۹ گزینهٔ «رد»، نه گزینهٔ منتخب ۰۴ «انتخاب در لحظه» —
// آن کار کارت ۱۳ است و همین فایل را دوباره صاحب می‌شود، OQ-4 = ج، PACK.md).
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

// پ۳/OQ-7: اشانتیون تأمین‌کننده — رسید ورودی بهای صفر.
const supplierFreebieBodySchema = noteSchema.extend({
  kind: z.literal('SUPPLIER_FREEBIE'),
  payload: z.object({ supplierId: z.string().trim().min(1).nullish() }),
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
    if (err instanceof ClosedPeriodError) {
      return jsonError(closedPeriodMessage(err.jalaliYear, err.quarter, 'نتیجه'), 409)
    }
    if (err instanceof DiscrepancyNotFoundError) return jsonError('مغایرت یافت نشد', 404)
    if (err instanceof DiscrepancyAlreadyResolvedError) return jsonError('این مغایرت قبلاً بررسی شده است', 409)
    if (err instanceof DiscrepancyResolutionNoteRequiredError) return jsonError('توضیح اصلاح اجباری است', 422)
    if (err instanceof DiscrepancyResolutionEffectMissingError) {
      return jsonError('این نوع نتیجه هنوز پیاده‌سازی نشده است', 501)
    }
    throw err
  }
}
