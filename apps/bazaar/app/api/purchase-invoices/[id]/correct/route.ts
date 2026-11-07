// فاز ۱۹ کارت ۱۲ (سند docs/bazaar/features/inventory-discrepancy.md §۵ پ۴ دورهٔ باز؛
// تصمیم‌های پک ق۵/ق۶/ق۷/ق۸؛ OQ-3 = الف).
//
// 🔴 یک فاکتور خرید CONFIRMED از راه PATCH معمولی اصلاً ویرایش‌پذیر نیست
// (app/api/purchase-invoices/[id]/route.ts:85، ق۶ پک) — آن ۴۰۹ عمداً شل نشده است.
// این مسیر یک فعل تازه و باریک است: فقط مقدار (و اختیاری قیمت واحد) یک قلم را اصلاح
// می‌کند، هیچ چیز دیگری را ویرایش نمی‌کند، و فاکتور DRAFT/CANCELLED را رد می‌کند.
//
// منطق نوشتن در lib/inventory/resolve-invoice-error.ts::correctPurchaseInvoiceLine —
// همان تابع از مسیر دفتر مغایرت هم صدا زده می‌شود (resolveInvoiceError، کارت ۰۷/۱۱w).
// این‌جا بدون discrepancyId صدا زده می‌شود — این مسیر مستقل است، لازم نیست اصلاح از
// یک ردیف دفتر مغایرت کشف شده باشد.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { ClosedPeriodError, closedPeriodMessage } from '@/lib/periods/closed-period-guard'
import {
  PurchaseInvoiceErrorDiscountExceedsAmountError,
  PurchaseInvoiceErrorInvoiceNotFoundError,
  PurchaseInvoiceErrorItemNotFoundError,
  PurchaseInvoiceErrorNotConfirmedError,
  correctPurchaseInvoiceLine,
} from '@/lib/inventory/resolve-invoice-error'

// correctedQty: مقدار پایه — همان واحد ستون PurchaseInvoiceItem.qty (z.int()، مثل زودِ
// همین payload در زودِ zod کارت ۱۱w، app/api/inventory/discrepancies/[id]/resolve/
// route.ts). صفر مجاز است (کالا اصلاً دریافت نشده بود)، منفی رد می‌شود.
const correctBodySchema = z.object({
  purchaseInvoiceItemId: z.string().trim().min(1, 'قلم فاکتور باید مشخص باشد'),
  correctedQty: z.int().min(0, 'مقدار اصلاح‌شده نمی‌تواند منفی باشد'),
  correctedUnitPrice: z.int().min(0, 'قیمت واحد نمی‌تواند منفی باشد').nullish(),
  note: z.string().trim().min(1, 'توضیح اصلاح اجباری است'),
})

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

  const parsed = correctBodySchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  try {
    const result = await db.$transaction((tx) =>
      correctPurchaseInvoiceLine(tx, {
        organizationId,
        purchaseInvoiceId: id,
        purchaseInvoiceItemId: data.purchaseInvoiceItemId,
        correctedQty: data.correctedQty,
        correctedUnitPrice: data.correctedUnitPrice,
        actorId: user.id,
        now: new Date(),
        note: data.note,
      }),
    )
    return NextResponse.json({ success: true, data: result })
  } catch (err) {
    if (err instanceof ClosedPeriodError) {
      return jsonError(closedPeriodMessage(err.jalaliYear, err.quarter, 'اصلاح'), 409)
    }
    if (err instanceof PurchaseInvoiceErrorInvoiceNotFoundError) return jsonError('فاکتور خرید یافت نشد', 404)
    if (err instanceof PurchaseInvoiceErrorNotConfirmedError) {
      return jsonError('فقط فاکتور خرید تأییدشده با این مسیر اصلاح می‌شود', 409)
    }
    if (err instanceof PurchaseInvoiceErrorItemNotFoundError) return jsonError('قلم فاکتور یافت نشد', 404)
    if (err instanceof PurchaseInvoiceErrorDiscountExceedsAmountError) {
      return jsonError('تخفیف این قلم از مبلغ اصلاح‌شده‌اش بیشتر است', 422)
    }
    throw err
  }
}
