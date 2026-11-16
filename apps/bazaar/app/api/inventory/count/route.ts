// فاز ۱۰ بند ۵ (docs/bazaar/features/inventory.md): شمارش و اصلاح موجودی.
// الگو: apps/bazaar/app/api/returns/route.ts (GET صفحه‌بندی‌شده + POST تراکنشی، همان
// سطح دسترسی ADMIN/SUPER_ADMIN — فاز ۶ هنوز نیامده).
//
// فاز ۲۷ کارت ۲۲ (Q32=الف/Q35،Q37=الف؛ docs/bazaar/tasks/phase-27/cards/22.md): بُعد
// پارتی روی شمارش. منطق تراکنشی POST به app/api/inventory/count.server.ts منتقل شد
// (کامنت سر آن فایل: بدون session واقعی تست‌پذیر بماند). GET برای کالای ردیابی‌شده با
// کلید featureTracing روشن یک ردیف به‌ازای هر پارتی برمی‌گرداند؛ کالای بدون ردیابی (یا
// ردیابی با کلید خاموش، Q37) دقیقاً همان یک ردیف امروز را می‌گیرد — شکلش عوض نمی‌شود.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { assertPeriodOpen, ClosedPeriodError, closedPeriodMessage } from '@/lib/periods/closed-period-guard'
import {
  CountBatchLevelOnUntrackedProductError,
  CountBatchNotFoundError,
  CountProductNotFoundError,
  submitCount,
  type CountSubmissionItem,
} from '../count.server'

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await getOrgFilter(user)
  if (!organizationId) {
    return jsonError('کاربر به سازمانی متصل نیست', 403)
  }

  const sp = req.nextUrl.searchParams
  const page = Math.max(1, parseInt(sp.get('page') ?? '1'))
  const limit = Math.min(200, Math.max(1, parseInt(sp.get('limit') ?? '50')))
  const search = sp.get('search')?.trim() ?? ''
  const categoryId = sp.get('categoryId') ?? undefined
  const supplierId = sp.get('supplierId') ?? undefined

  const where = {
    isActive: true,
    organizationId,
    ...(categoryId ? { categoryId } : {}),
    ...(supplierId ? { supplierId } : {}),
    ...(search ? { name: { contains: search, mode: 'insensitive' as const } } : {}),
  }

  const [rows, total, organization] = await Promise.all([
    db.product.findMany({
      where,
      select: {
        id: true,
        name: true,
        sku: true,
        unit: true,
        stockQty: true,
        trackInventory: true,
        tracingMode: true,
        category: { select: { id: true, name: true } },
        supplier: { select: { id: true, name: true } },
      },
      orderBy: { name: 'asc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.product.count({ where }),
    db.organization.findUnique({ where: { id: organizationId }, select: { featureTracing: true } }),
  ])

  // کارت ۲۲ (Q32=الف/Q37=الف): فقط وقتی کلید سراسری روشن است بُعد پارتی اضافه می‌شود —
  // خاموش‌بودنش یعنی دقیقاً همان صفحهٔ سطح‌کالای امروز (Q37)، شکل ردیف‌ها عوض نمی‌شود.
  const featureTracing = organization?.featureTracing ?? false
  const trackedProductIds = featureTracing
    ? rows.filter((p) => p.tracingMode !== 'NONE').map((p) => p.id)
    : []

  const batches = trackedProductIds.length > 0
    ? await db.productBatch.findMany({
        where: { organizationId, productId: { in: trackedProductIds } },
        select: { id: true, productId: true, batchNo: true, expiresAt: true, qty: true, isUnknown: true },
        orderBy: [{ expiresAt: 'asc' }, { createdAt: 'asc' }],
      })
    : []

  const batchesByProduct = new Map<string, typeof batches>()
  for (const b of batches) {
    const arr = batchesByProduct.get(b.productId)
    if (arr) arr.push(b)
    else batchesByProduct.set(b.productId, [b])
  }

  // 🔴 کالای بدون ردیابی (یا ردیابی با کلید خاموش) دقیقاً همان شکل امروز می‌گیرد — کلید
  // `batches` اصلاً روی این ردیف‌ها نیست، نه آرایهٔ خالی، تا هیچ مصرف‌کننده‌ای که فقط
  // فیلدهای قدیمی را می‌خواند رفتارش عوض نشود.
  const items = rows.map((p) => {
    const { tracingMode, ...rest } = p
    if (featureTracing && tracingMode !== 'NONE') {
      return {
        ...rest,
        batches: (batchesByProduct.get(p.id) ?? []).map((b) => ({
          batchId: b.id,
          batchNo: b.batchNo,
          expiresAt: b.expiresAt,
          qty: b.qty,
          isUnknown: b.isUnknown,
        })),
      }
    }
    return rest
  })

  return NextResponse.json({
    success: true,
    data: { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } },
  })
}

// فاز ۲۷ کارت ۲۲ (Q32=الف): هر قلم یا سطح‌کالا (countedQty، دقیقاً شکل امروز) یا
// به‌ازای پارتی (batches) است — هر دو هم‌زمان یا هیچ‌کدام رد می‌شود (refine پایین).
const batchCountLineSchema = z.object({
  batchId: z.string().min(1),
  countedQty: z.int().min(0, 'موجودی شمرده‌شدهٔ پارتی نمی‌تواند منفی باشد'),
})

const adjustmentItemSchema = z
  .object({
    productId: z.string().min(1),
    countedQty: z.int().min(0, 'موجودی شمرده‌شده نمی‌تواند منفی باشد').optional(),
    batches: z.array(batchCountLineSchema).min(1, 'فهرست پارتی‌ها نمی‌تواند خالی باشد').optional(),
  })
  .refine((v) => (v.countedQty !== undefined) !== (v.batches !== undefined), {
    message: 'هر قلم شمارش باید یا مقدار کل کالا یا فهرست پارتی‌ها را بدهد، نه هر دو یا هیچ‌کدام',
  })

const adjustmentSubmitSchema = z.object({
  note: z.string().trim().min(1, 'توضیح اصلاح اجباری است'),
  items: z.array(adjustmentItemSchema).min(1, 'حداقل یک کالا باید شمارش شده باشد'),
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

  const parsed = adjustmentSubmitSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  // یک «الان» واحد پیش از باز شدن تراکنش — نه داخل حلقه — تا همهٔ ردیف‌های این شمارش
  // (چند کالایی) در یک دوره بمانند حتی اگر تراکنش از نیمه‌شب مرز فصل بگذرد؛ `StockMove`
  // ستون تاریخ رویداد ندارد، پس دورهٔ اصلاح همان لحظهٔ نوشتن است (ق۳ پک).
  const now = new Date()

  try {
    const result = await db.$transaction(async (tx) => {
      // محافظ دورهٔ بسته، اولین دستور داخل تراکنش و پیش از هر خوانش/نوشتن (ق۱۲ پک).
      await assertPeriodOpen(tx, organizationId, now)

      // هستهٔ واقعی — count.server.ts (کارت ۲۲): سه مسیر سطح‌کالا/به‌ازای پارتی/
      // سطح‌کالای بدون‌پارتیِ کالای ردیابی‌شده (کامنت سر آن فایل).
      return submitCount(tx, {
        organizationId,
        actorId: user.id,
        note: data.note,
        items: data.items as CountSubmissionItem[],
        now,
      })
    })

    return NextResponse.json({ success: true, data: { applied: result } })
  } catch (err) {
    if (err instanceof ClosedPeriodError) {
      return jsonError(closedPeriodMessage(err.jalaliYear, err.quarter, 'اصلاح'), 409)
    }
    if (err instanceof CountProductNotFoundError) return jsonError(err.message, 404)
    if (err instanceof CountBatchNotFoundError) return jsonError(err.message, 404)
    if (err instanceof CountBatchLevelOnUntrackedProductError) return jsonError(err.message, 422)
    throw err
  }
}
