// فاز ۱۷ گام ۴ (سند بخش ۲): دفتر سرمایهٔ یک ذی‌نفع — مثل صورت‌حساب بانکی.
//
// ⚠️ مرتب‌سازی و ماندهٔ در حال اجرا هر دو روی `occurredAt` حساب می‌شوند، نه `createdAt`
// (تلهٔ ۶-۵). اگر آورده‌ای با ده روز تأخیر ثبت شود، در دفتر باید سر جای **تاریخ خودش**
// بنشیند و مانده از همان‌جا بالا برود؛ وگرنه وزن زمانی گام ۵ ده روز کم می‌آورد.
//
// امکان ثبت دستی حرکت سرمایه (POST) هم این‌جاست: آوردهٔ نقدی مستقل از فاکتور، برداشت،
// و اصلاح دستی. `CREDIT_OPEN`/`CREDIT_CLOSE` عمداً پذیرفته نمی‌شوند — آن دو فقط از
// مسیر خودکار فاکتور و پرداخت می‌آیند تا با دفتر بدهی هم‌خوان بمانند.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { startOfTehranDay } from '@/lib/reports/date-range'

const MANUAL_KINDS = ['CONTRIBUTION', 'WITHDRAWAL', 'ADJUSTMENT'] as const

const createSchema = z
  .object({
    kind: z.enum(MANUAL_KINDS),
    amount: z.number().int('مبلغ باید عدد صحیح باشد').refine((v) => v !== 0, 'مبلغ نمی‌تواند صفر باشد'),
    occurredAt: z.string().min(1, 'تاریخ رویداد الزامی است'),
    note: z.string().trim().nullable().optional(),
  })
  .refine((v) => v.kind !== 'ADJUSTMENT' || Boolean(v.note?.trim()), {
    // سند بند ۳-۴: «اصلاح دستی، با note اجباری». یک عدد اصلاحی بدون دلیل، شش ماه بعد
    // قابل دفاع نیست.
    message: 'برای «اصلاح دستی» نوشتن توضیح اجباری است',
  })

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const stakeholder = await db.stakeholder.findFirst({ where: { id, organizationId } })
  if (!stakeholder) return jsonError('ذی‌نفع یافت نشد', 404)

  const moves = await db.capitalMove.findMany({
    where: { organizationId, stakeholderId: id },
    include: {
      purchaseInvoice: { select: { id: true, number: true } },
      paymentOut: { select: { id: true, paidAt: true, method: true } },
      createdBy: { select: { name: true } },
    },
    orderBy: [{ occurredAt: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
  })

  let running = 0
  const rows = moves.map((move) => {
    running += move.amount
    return { ...move, balanceAfter: running }
  })

  return NextResponse.json({
    success: true,
    data: { stakeholder, moves: rows, capitalBalance: running },
  })
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const stakeholder = await db.stakeholder.findFirst({
    where: { id, organizationId },
    select: { id: true },
  })
  if (!stakeholder) return jsonError('ذی‌نفع یافت نشد', 404)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = createSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  const occurredAt = startOfTehranDay(new Date(data.occurredAt))
  if (Number.isNaN(occurredAt.getTime())) return jsonError('تاریخ رویداد نامعتبر است', 422)

  // علامت از روی نوع تحمیل می‌شود، نه از روی چیزی که کلاینت فرستاده: آورده همیشه مثبت،
  // برداشت همیشه منفی. فقط ADJUSTMENT هر دو علامت را می‌پذیرد چون کارش دقیقاً همین است.
  const amount =
    data.kind === 'CONTRIBUTION'
      ? Math.abs(data.amount)
      : data.kind === 'WITHDRAWAL'
        ? -Math.abs(data.amount)
        : data.amount

  const move = await db.capitalMove.create({
    data: {
      organizationId,
      stakeholderId: id,
      kind: data.kind,
      amount,
      occurredAt,
      note: data.note?.trim() || null,
      createdById: user.id,
    },
  })

  return NextResponse.json({ success: true, data: move }, { status: 201 })
}
