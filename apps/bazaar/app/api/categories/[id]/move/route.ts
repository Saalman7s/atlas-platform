// فاز ۲۷ کارت ۱۰ — POST /api/categories/[id]/move { newParentId }
// Q3=ب: جابه‌جایی زیردرخت با به‌روزرسانی path/depth همهٔ نسل‌ها در یک تراکنش.
// wouldCreateCycle از lib/categories/path به‌جای حلقهٔ while (cursor) قدیمی:
// N کوئری برای بررسی چرخه → صفر کوئری (path ماتریالیزه کافی است).
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { moveSubtree } from '@/lib/categories/move-subtree.server'

const moveSchema = z.object({
  newParentId: z.string().trim().min(1).nullable(),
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

  const parsed = moveSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)

  const { newParentId } = parsed.data

  // moveSubtree: یک تراکنش — همهٔ بررسی‌ها (حلقه، وجود والد) پیش از هر نوشتن.
  // خروجی: null = موفق، رشته = پیام خطای فارسی (همان قرارداد lib/units/catalog.ts).
  const error = await moveSubtree(organizationId, id, newParentId)
  if (error) {
    // «حلقه در درخت» ⟹ ۴۲۲ (عملیات نامعتبر، نه conflict منابع)
    return jsonError(error, 422)
  }

  return NextResponse.json({ success: true })
}
