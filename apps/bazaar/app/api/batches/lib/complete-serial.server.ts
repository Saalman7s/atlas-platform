// فاز ۲۷ کارت ۲۴ (Q36=الف) — تراکنش «تکمیل سریال ناتمام»، جدا از route.
//
// چرا جدا: مسیر HTTP بدون next-auth قابل تست نیست (الگوی خانه،
// `app/api/products/products.server.test.ts:96` — «چون requireSession قابل mock
// نیست، تابع پایه را مستقیم تست می‌کنیم»). پس همهٔ تصمیم‌ها این‌جاست و route فقط
// نشست/نقش/سازمان را می‌گیرد و نتیجه را به NextResponse ترجمه می‌کند. تست کارت
// (یکسان‌ماندن `InvoiceItem.batchId`، ۴۰۹ سریال تکراری) مستقیم همین تابع را
// صدا می‌زند، نه یک کپی از منطقش.
import type { Db } from '@/lib/db'
import { appendCompletionNote, validateSerial } from './serial-completion'

export interface CompleteSerialInput {
  organizationId: string
  batchId: string
  /** همان چیزی که اپراتور تایپ کرده — اعتبارسنجی و trim این‌جا انجام می‌شود */
  rawSerial: unknown
  /** نام کاربر برای خط ممیزی؛ همان `session.user.name` */
  userName: string
  /** زمان مرجع؛ برای تست قابل تزریق */
  now?: Date
}

export interface CompleteSerialOk {
  ok: true
  data: {
    id: string
    batchNo: string
    isUnknown: boolean
    note: string | null
    /** شناسهٔ قلم‌های فاکتوری که به این پارتی وصل‌اند — **دست‌نخورده** */
    invoiceItemIds: string[]
  }
}
export interface CompleteSerialFail {
  ok: false
  status: number
  message: string
}
export type CompleteSerialResult = CompleteSerialOk | CompleteSerialFail

export async function completeSerial(
  db: Db,
  input: CompleteSerialInput,
): Promise<CompleteSerialResult> {
  const serial = validateSerial(input.rawSerial)
  if (!serial.ok) return { ok: false, status: serial.status, message: serial.message }

  const batch = await db.productBatch.findFirst({
    where: { id: input.batchId, organizationId: input.organizationId },
    select: {
      id: true,
      productId: true,
      batchNo: true,
      kind: true,
      isUnknown: true,
      note: true,
      invoiceItems: { select: { id: true } },
    },
  })
  if (!batch) return { ok: false, status: 404, message: 'پارتی یافت نشد' }
  if (batch.kind !== 'SERIAL') {
    return { ok: false, status: 422, message: 'این ردیف یک سریال نیست و تکمیل نمی‌شود' }
  }
  if (!batch.isUnknown) {
    return { ok: false, status: 409, message: 'سریال این ردیف قبلاً تکمیل شده است' }
  }
  if (batch.invoiceItems.length === 0) {
    // پارتی «نامعلوم (اولیه)» کارت ۱۸ هیچ قلم فاکتوری ندارد؛ تکمیلش یعنی تبدیل یک
    // طبقه‌بندی موجودی به یک سریال جعلی. تقسیمش کار صفحهٔ شمارش است، نه این مسیر.
    return {
      ok: false,
      status: 422,
      message: 'این پارتی به هیچ فروشی وصل نیست؛ تکمیل سریال فقط روی ردیف فروش معنا دارد',
    }
  }

  const duplicateMessage = `سریال «${serial.batchNo}» برای این کالا قبلاً ثبت شده است`

  // یکتایی در سطح اپ با پیام فارسی روشن؛ پشتوانهٔ نهایی
  // `@@unique([organizationId, productId, batchNo])` است و در catch هم گرفته
  // می‌شود — بین این خواندن و نوشتن، یک درخواست موازی می‌تواند همان سریال را ببرد.
  const duplicate = await db.productBatch.findFirst({
    where: {
      organizationId: input.organizationId,
      productId: batch.productId,
      batchNo: serial.batchNo,
    },
    select: { id: true },
  })
  if (duplicate && duplicate.id !== batch.id) {
    return { ok: false, status: 409, message: duplicateMessage }
  }

  const note = appendCompletionNote(batch.note, input.userName, input.now ?? new Date())

  try {
    // 🔴 دقیقاً سه ستون. هیچ `invoiceItem.update`ای در این فایل نیست و نباید باشد.
    const updated = await db.productBatch.update({
      where: { id: batch.id },
      data: { batchNo: serial.batchNo, isUnknown: false, note },
      select: { id: true, batchNo: true, isUnknown: true, note: true },
    })
    return { ok: true, data: { ...updated, invoiceItemIds: batch.invoiceItems.map((i) => i.id) } }
  } catch (err) {
    if ((err as { code?: string }).code === 'P2002') {
      return { ok: false, status: 409, message: duplicateMessage }
    }
    throw err
  }
}
