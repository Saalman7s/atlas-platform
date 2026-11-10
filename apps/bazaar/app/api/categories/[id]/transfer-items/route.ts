// فاز ۲۷ کارت ۱۰ — POST /api/categories/[id]/transfer-items { targetCategoryId }
// Q40=ج: انتقال کالاهای یک گروه به گروه دیگر و غیرفعال‌کردن منبع.
//
// 🔴 Q40=ج — چرا transfer-items ایمن است (و چرا کارت ۲۸ وجود دارد):
// سوابق گذشته با کالاها منتقل نمی‌شوند. هر InvoiceItem.categoryIdAtSale مقدار خودش را
// در لحظهٔ ثبت گرفته و برای همیشه همان می‌ماند (onDelete: Restrict در کارت ۲۸). پس
// «فروش به تفکیک گروه» یک دورهٔ بسته دقیقاً همان‌طور نشان می‌دهد که در لحظهٔ ثبت بود —
// حتی پس از انتقال همهٔ کالاهای آن گروه. این دقیقاً دلیل وجود snapshot در کارت ۲۸ است.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { wouldCreateCycle } from '@/lib/categories/path'

const transferSchema = z.object({
  targetCategoryId: z.string().trim().min(1, 'گروه مقصد الزامی است'),
})

// ─── تابع خالص صادرشده برای تست‌پذیری ──────────────────────────────────────
export interface TransferCheck {
  ok: true
}
export interface TransferRefusal {
  ok: false
  message: string
  status: number
}
export type TransferResult = TransferCheck | TransferRefusal

/**
 * آیا انتقال کالاها از `sourceId` به `targetId` مجاز است؟
 * همهٔ تصمیم‌ها روی داده‌های از‌پیش‌بارگذاری‌شده — بدون کوئری، تست‌پذیر.
 */
export function canTransferItems(params: {
  /** آیا منبع زیرگروه دارد؟ — اگر دارد باید اول منتقل شوند */
  sourceHasChildren: boolean
  /** آیا مقصد در همان سازمان است؟ */
  sameOrganization: boolean
  /** آیا مقصد یک برگ است (Q1=الف: هیچ کالایی روی غیربرگ نمی‌نشیند)؟ */
  targetIsLeaf: boolean
  /** آیا مقصد فعال است؟ (گروه غیرفعال کالای جدید نمی‌گیرد) */
  targetIsActive: boolean
  /** آیا مقصد نسل منبع است؟ (انتقال به نسل خودش چرخه می‌سازد) */
  targetIsDescendantOfSource: boolean
}): TransferResult {
  if (params.sourceHasChildren) {
    return {
      ok: false,
      message: 'این گروه زیرگروه دارد. ابتدا زیرگروه‌ها را منتقل کنید، سپس کالاها را انتقال دهید.',
      status: 409,
    }
  }
  if (!params.sameOrganization) {
    return { ok: false, message: 'گروه مقصد در سازمان دیگری است', status: 422 }
  }
  if (params.targetIsDescendantOfSource) {
    return {
      ok: false,
      message: 'گروه مقصد نسل گروه منبع است؛ انتقال به نسل خودش مجاز نیست.',
      status: 422,
    }
  }
  if (!params.targetIsLeaf) {
    return {
      ok: false,
      message: 'گروه مقصد زیرگروه دارد. کالا فقط روی گروه‌های برگ (بدون زیرگروه) قابل انتقال است (Q1=الف).',
      status: 422,
    }
  }
  if (!params.targetIsActive) {
    return {
      ok: false,
      message: 'گروه مقصد غیرفعال است و کالای جدید نمی‌گیرد. ابتدا گروه مقصد را فعال کنید.',
      status: 409,
    }
  }
  return { ok: true }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id: sourceId } = await params

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = transferSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const { targetCategoryId } = parsed.data

  if (targetCategoryId === sourceId) {
    return jsonError('گروه مقصد نمی‌تواند همان گروه منبع باشد', 422)
  }

  // ─── خواندن منبع ──────────────────────────────────────────────────────────
  const source = await db.category.findFirst({
    where: { id: sourceId, organizationId },
    select: { id: true, path: true },
  })
  if (!source) return jsonError('دسته‌بندی منبع یافت نشد', 404)

  // ─── خواندن مقصد ──────────────────────────────────────────────────────────
  const target = await db.category.findFirst({
    where: { id: targetCategoryId },
    select: { id: true, organizationId: true, path: true, isActive: true },
  })
  if (!target) return jsonError('دسته‌بندی مقصد یافت نشد', 404)

  // ─── بارگذاری داده برای تصمیم‌گیری ────────────────────────────────────────
  const [sourceChildCount, targetChildCount] = await Promise.all([
    db.category.count({ where: { organizationId, parentId: sourceId } }),
    db.category.count({ where: { organizationId: target.organizationId, parentId: targetCategoryId } }),
  ])

  const check = canTransferItems({
    sourceHasChildren: sourceChildCount > 0,
    sameOrganization: target.organizationId === organizationId,
    targetIsLeaf: targetChildCount === 0,
    targetIsActive: target.isActive,
    targetIsDescendantOfSource: wouldCreateCycle(source.path, target.path),
  })

  if (!check.ok) return jsonError(check.message, check.status)

  // ─── تراکنش: انتقال کالاها + غیرفعال‌کردن منبع ──────────────────────────
  // 🔴 Q40=ج: منبع هرگز حذف نمی‌شود — فقط isActive=false می‌شود تا:
  // ۱. سوابق InvoiceItem.categoryIdAtSale دست‌نخورده بمانند (FK با RESTRICT)
  // ۲. «فروش به تفکیک گروه» دوره‌های گذشته بدون تغییر بماند (کامنت سر فایل)
  const result = await db.$transaction(async (tx) => {
    const moved = await tx.product.updateMany({
      where: { organizationId, categoryId: sourceId },
      data: { categoryId: targetCategoryId },
    })

    await tx.category.update({
      where: { id: sourceId },
      data: { isActive: false },
    })

    return { movedCount: moved.count }
  })

  return NextResponse.json({ success: true, data: { movedCount: result.movedCount } })
}
