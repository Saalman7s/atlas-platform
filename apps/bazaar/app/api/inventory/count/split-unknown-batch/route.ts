// فاز ۲۷ کارت ۲۲ (Q34=الف: «تقسیم بعدی با صفحهٔ شمارش»؛
// docs/bazaar/tasks/phase-27/cards/22.md): عملیات مستقلِ «تقسیم پارتی نامعلوم» —
// بخشی از پارتی افتتاحیهٔ «نامعلوم (اولیه)» به یک پارتی تازهٔ نام‌دار با انقضای واقعی
// می‌رود. منطق واقعی در lib/inventory/split-unknown-batch.ts (کامنت سر آن فایل) —
// این‌جا فقط گیت دسترسی، زود + محافظ دورهٔ بسته (هر حرکت انباری، صرف‌نظر از نوع، از
// همان الگوی count/route.ts پیروی می‌کند) و نگاشت خطاهای نام‌دار به HTTP است.
//
// 🔴 عمداً زیرمسیر route.ts شمارش است، نه عملی که خودش بی‌صدا داخل POST شمارش اجرا
// شود — سند کارت: «Expose it as a distinct, named operation, not as a side effect of
// a count».
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { assertPeriodOpen, ClosedPeriodError, closedPeriodMessage } from '@/lib/periods/closed-period-guard'
import {
  splitUnknownBatch,
  SplitBatchNoConflictError,
  SplitProductNotFoundError,
  SplitProductNotTrackedError,
  SplitQtyInvalidError,
  UnknownBatchNotFoundError,
} from '@/lib/inventory/split-unknown-batch'

const splitBodySchema = z.object({
  productId: z.string().min(1),
  splitQty: z.int().min(1, 'مقدار تقسیم باید بزرگ‌تر از صفر باشد'),
  newBatchNo: z.string().trim().min(1, 'شمارهٔ پارتی تازه اجباری است'),
  newExpiresAt: z.string().trim().min(1).nullish(),
  note: z.string().trim().min(1, 'توضیح اجباری است'),
})

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  let body: unknown
  try { body = await req.json() } catch { return jsonError('بدنهٔ درخواست نامعتبر است', 400) }

  const parsed = splitBodySchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  let newExpiresAt: Date | null = null
  if (data.newExpiresAt) {
    newExpiresAt = new Date(data.newExpiresAt)
    if (Number.isNaN(newExpiresAt.getTime())) return jsonError('تاریخ انقضا نامعتبر است', 422)
  }

  const now = new Date()

  try {
    const result = await db.$transaction(async (tx) => {
      // محافظ دورهٔ بسته — همان الگوی POST شمارش (ق۱۲ پک)، چون این عملیات هم دو
      // StockMove واقعی می‌نویسد.
      await assertPeriodOpen(tx, organizationId, now)

      return splitUnknownBatch(tx, {
        organizationId,
        productId: data.productId,
        splitQty: data.splitQty,
        newBatchNo: data.newBatchNo,
        newExpiresAt,
        actorId: user.id,
        note: data.note,
      })
    })

    return NextResponse.json({ success: true, data: result })
  } catch (err) {
    if (err instanceof ClosedPeriodError) {
      return jsonError(closedPeriodMessage(err.jalaliYear, err.quarter, 'تقسیم پارتی'), 409)
    }
    if (err instanceof SplitProductNotFoundError) return jsonError(err.message, 404)
    if (err instanceof UnknownBatchNotFoundError) return jsonError(err.message, 404)
    if (err instanceof SplitProductNotTrackedError) return jsonError(err.message, 422)
    if (err instanceof SplitQtyInvalidError) return jsonError(err.message, 422)
    if (err instanceof SplitBatchNoConflictError) return jsonError(err.message, 409)
    throw err
  }
}
