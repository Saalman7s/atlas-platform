// فاز ۲۷ کارت ۲۴ (Q36=الف) — تکمیل یک سریال ناتمام.
//
// POST /api/batches/incomplete-serials/[id]/complete { batchNo }
//   → { success, data: { id, batchNo, isUnknown, note, invoiceItemIds } }
//
// 🔴 این عملیات دقیقاً سه ستون می‌نویسد و هیچ چیز دیگری:
//      batchNo   = سریال واقعی
//      isUnknown = false
//      note      = یادداشت قبلی + «تکمیل سریال توسط <کاربر> در <تاریخ جلالی>»
//    `InvoiceItem.batchId` **بازنویسی نمی‌شود**، قیمت دوباره حساب نمی‌شود، فاکتور
//    باز نمی‌شود. وعدهٔ Q36 («فاکتور از لحظهٔ فروش قطعی است») فقط به این شرط
//    به‌معنای واقعی کلمه درست است که ردیفِ همان پارتی اصلاح شود، نه ارجاع فاکتور.
//    A8 پک: «InvoiceItem.batchId is never rewritten».
//
// 🔴 دسترسی: `requireAdmin` — Q36=الف «تکمیل فقط توسط مدیر».
// منطق در `../../../lib/complete-serial.server.ts` است تا تست کارت بتواند بدون
// mock کردن next-auth همان تصمیم‌ها را بسنجد.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireAdmin, requireSession } from '@/lib/api-helpers'
import { completeSerial } from '../../../lib/complete-serial.server'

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

  const result = await completeSerial(db, {
    organizationId,
    batchId: id,
    rawSerial: body.batchNo,
    userName: user.name,
  })
  if (!result.ok) return jsonError(result.message, result.status)

  return NextResponse.json({ success: true, data: result.data })
}
