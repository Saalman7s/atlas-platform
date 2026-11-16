// فاز ۲۷ کارت ۳۱ — POST /api/manager-pin/verify: صندوق‌دار (OPERATOR) این را سر
// صندوق صدا می‌زند؛ هویت مدیرِ تأییدکننده از خودِ PIN شناخته می‌شود، نه از نشست —
// پس نقش لازم نیست مدیر باشد، فقط کارمند فروشگاه (requireStaff).
//
// 🔵 مال این کارت نیست: فراخوانی این endpoint سر صندوق و نوشتن چهارگانهٔ ردپا —
// کارت ۲۰، زیر app/(protected)/pos/** و app/api/invoices/**. این route فقط تابع
// و قرارداد (approvalId یک‌بارمصرف) را می‌دهد.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { jsonError, requireOrgId, requireSession, requireStaff } from '@/lib/api-helpers'
import { verifyManagerPin } from '@/lib/manager-pin/verify.server'

const postSchema = z.object({
  pin: z.string().min(1, 'کد عبور الزامی است'),
  productId: z.string().optional(),
  batchId: z.string().optional(),
})

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireStaff(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = postSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)

  // 🔴 PIN هرگز در URL/query نیست (فقط بدنهٔ POST)؛ و همین‌جا هم در هیچ لاگ/پیام
  // خطایی تکرار نمی‌شود.
  const result = await verifyManagerPin({
    organizationId,
    attemptedById: user.id,
    pin: parsed.data.pin,
    productId: parsed.data.productId ?? null,
    batchId: parsed.data.batchId ?? null,
  })

  if (!result.ok) {
    if (result.status === 503) return jsonError(result.error, 503)
    if (result.status === 423) {
      return NextResponse.json({ ok: false, error: result.error, until: result.until }, { status: 423 })
    }
    return NextResponse.json({ ok: false, error: result.error, remaining: result.remaining }, { status: 400 })
  }

  // 🔴 عمداً field-by-field، نه `NextResponse.json(result)` — حتی اگر فردا نوع
  // داخلی VerifyManagerPinResult یک فیلد اشتباه (managerId مثلاً) اضافه کند، این
  // whitelist صریح جلوی نشتش به کلاینت را می‌گیرد. managerId هرگز به کلاینت
  // برنمی‌گردد و هرگز از کلاینت پذیرفته نمی‌شود.
  return NextResponse.json({
    ok: true,
    approvalId: result.approvalId,
    managerName: result.managerName,
    method: result.method,
    at: result.at,
  })
}
