// فاز ۲۷ کارت ۲۴ (Q36=الف) — تکمیل یک سریال ناتمام.
//
// POST /api/batches/incomplete-serials/[id]/complete { batchNo }
//   → { success, data: { id, batchNo, isUnknown, note, invoiceItemIds } }
//
// 🔴 این تراکنش دقیقاً سه ستون می‌نویسد و هیچ چیز دیگری:
//      batchNo   = سریال واقعی
//      isUnknown = false
//      note      = یادداشت قبلی + «تکمیل سریال توسط <کاربر> در <تاریخ جلالی>»
//    `InvoiceItem.batchId` **بازنویسی نمی‌شود**، قیمت دوباره حساب نمی‌شود، فاکتور
//    باز نمی‌شود. وعدهٔ Q36 («فاکتور از لحظهٔ فروش قطعی است») فقط به این شرط
//    به‌معنای واقعی کلمه درست است که ردیفِ همان پارتی اصلاح شود، نه ارجاع فاکتور.
//    A8 پک: «InvoiceItem.batchId is never rewritten».
//
// 🔴 دسترسی: `requireAdmin` — Q36=الف «تکمیل فقط توسط مدیر».
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireAdmin, requireSession } from '@/lib/api-helpers'
import { appendCompletionNote, validateSerial } from '../../../lib/serial-completion'

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await getOrgFilter(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await ctx.params

  let body: { batchNo?: unknown }
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const serial = validateSerial(body.batchNo)
  if (!serial.ok) return jsonError(serial.message, serial.status)

  const batch = await db.productBatch.findFirst({
    where: { id, organizationId },
    select: {
      id: true,
      productId: true,
      batchNo: true,
      kind: true,
      isUnknown: true,
      note: true,
      invoiceItems: { select: { id: true, batchId: true } },
    },
  })
  if (!batch) return jsonError('پارتی یافت نشد', 404)
  if (batch.kind !== 'SERIAL') {
    return jsonError('این ردیف یک سریال نیست و تکمیل نمی‌شود', 422)
  }
  if (!batch.isUnknown) {
    return jsonError('سریال این ردیف قبلاً تکمیل شده است', 409)
  }
  if (batch.invoiceItems.length === 0) {
    // پارتی «نامعلوم (اولیه)» کارت ۱۸ هیچ قلم فاکتوری ندارد؛ تکمیلش یعنی تبدیل یک
    // طبقه‌بندی موجودی به یک سریال جعلی. تقسیمش کار صفحهٔ شمارش است، نه این مسیر.
    return jsonError('این پارتی به هیچ فروشی وصل نیست؛ تکمیل سریال فقط روی ردیف فروش معنا دارد', 422)
  }

  // یکتایی در سطح اپ، با پیام فارسی روشن. پشتوانهٔ نهایی
  // `@@unique([organizationId, productId, batchNo])` است و در `catch` هم گرفته
  // می‌شود — بین این خواندن و نوشتن، یک درخواست موازی می‌تواند همان سریال را ثبت کند.
  const duplicate = await db.productBatch.findFirst({
    where: { organizationId, productId: batch.productId, batchNo: serial.batchNo },
    select: { id: true },
  })
  if (duplicate && duplicate.id !== batch.id) {
    return jsonError(`سریال «${serial.batchNo}» برای این کالا قبلاً ثبت شده است`, 409)
  }

  const note = appendCompletionNote(batch.note, user.name, new Date())

  try {
    const updated = await db.productBatch.update({
      where: { id: batch.id },
      data: { batchNo: serial.batchNo, isUnknown: false, note },
      select: { id: true, batchNo: true, isUnknown: true, note: true },
    })
    return NextResponse.json({
      success: true,
      data: {
        ...updated,
        // برای ممیزی: همان شناسه‌های قلم فاکتور که **دست نخورده‌اند**.
        invoiceItemIds: batch.invoiceItems.map((i) => i.id),
      },
    })
  } catch (err) {
    if ((err as { code?: string }).code === 'P2002') {
      return jsonError(`سریال «${serial.batchNo}» برای این کالا قبلاً ثبت شده است`, 409)
    }
    throw err
  }
}
