// فاز ۱۱ — تعیین تکلیف دستی یک تراکنش کارتخوان با نتیجهٔ نامعلوم.
//
// چرا وجود دارد: وقتی دستگاه پاسخ نمی‌دهد یا پاسخ ناشناخته می‌دهد، کد حق ندارد حدس
// بزند. تراکنش با وضعیت TIMEOUT/UNKNOWN می‌ماند و اپراتور باید روی خود دستگاه یا در
// پنل PSP ببیند پول کسر شده یا نه، و بعد این‌جا نتیجه را ثبت کند.
//
// فقط این دو انتقال مجاز است:
//   PENDING/UNKNOWN/TIMEOUT → SUCCESS  (پول واقعاً کسر شده — شمارهٔ پیگیری الزامی)
//   PENDING/UNKNOWN/TIMEOUT → FAILED   (کسر نشده — فاکتور بدون پرداخت می‌ماند)
//
// یک تراکنش SUCCESS هرگز از این‌جا برنمی‌گردد؛ برگرداندن پول مسیر «مرجوعی/ابطال» است.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireOrgId, requireSession } from '@/lib/api-helpers'

const resolveSchema = z.object({
  status: z.enum(['SUCCESS', 'FAILED'], { message: 'وضعیت باید SUCCESS یا FAILED باشد' }),
  terminalRef: z.string().trim().max(64).optional(),
  cardMask: z.string().trim().max(4).optional(),
  note: z.string().trim().max(300).optional(),
})

const RESOLVABLE = ['PENDING', 'UNKNOWN', 'TIMEOUT'] as const

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const payment = await db.payment.findFirst({ where: { id, organizationId } })
  if (!payment) return jsonError('پرداخت یافت نشد', 404)

  if (!(RESOLVABLE as readonly string[]).includes(payment.status)) {
    return jsonError(
      `این پرداخت در وضعیت «${payment.status}» است و تعیین تکلیف دستی نمی‌پذیرد`,
      409,
    )
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = resolveSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  // «موفق بود» بدون شمارهٔ پیگیری قابل حسابرسی نیست — بستن صندوق آخر شیفت باید بتواند
  // این تراکنش را با رسید دستگاه تطبیق بدهد.
  if (data.status === 'SUCCESS' && !data.terminalRef) {
    return jsonError('برای ثبت به‌عنوان موفق، شمارهٔ پیگیری دستگاه الزامی است', 422)
  }

  const updated = await db.payment.update({
    where: { id },
    data: {
      status: data.status,
      terminalRef: data.terminalRef ?? payment.terminalRef,
      cardMask: data.cardMask ?? payment.cardMask,
      settledAt: data.status === 'SUCCESS' ? new Date() : null,
      rawResponse: {
        ...(typeof payment.rawResponse === 'object' && payment.rawResponse !== null
          ? (payment.rawResponse as Record<string, unknown>)
          : {}),
        // ردّ تصمیم انسانی — چه کسی، کِی، و چرا این تراکنش را دستی بست
        resolvedManually: {
          by: user.id,
          byName: user.name,
          at: new Date().toISOString(),
          from: payment.status,
          to: data.status,
          note: data.note ?? null,
        },
      } as never,
    },
  })

  return NextResponse.json({ success: true, data: updated })
}
