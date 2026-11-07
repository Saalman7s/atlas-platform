// فاز ۱۱ — ویرایش/حذف یک ترمینال کارتخوان. فقط مدیر.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'

const TERMINAL_SELECT = {
  id: true,
  name: true,
  driver: true,
  host: true,
  port: true,
  terminalCode: true,
  merchantCode: true,
  timeoutSeconds: true,
  isActive: true,
  isDefault: true,
  createdAt: true,
} as const

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === '' ? null : v))
    .nullable()
    .optional()

const terminalUpdateSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  driver: z.enum(['MANUAL', 'MOCK', 'HTTP_JSON', 'TCP_RAW']).optional(),
  host: optionalText(120),
  port: z.number().int().min(1).max(65535).nullable().optional(),
  terminalCode: optionalText(40),
  merchantCode: optionalText(40),
  // ⚠️ خالی (رشتهٔ تهی یا null) یعنی «دست نزن»، نه «پاک کن» — چون API هرگز توکن را
  // برنمی‌گرداند، فرم ویرایش همیشه آن را خالی می‌فرستد؛ اگر خالی را «پاک کن» می‌گرفتیم،
  // هر ویرایش سادهٔ نام، توکن دستگاه را می‌پراند.
  // (باگ واقعی: nullable نبودن همین فیلد باعث شد ذخیرهٔ ویرایش با ۴۲۲ بی‌صدا رد شود.)
  authToken: z.string().trim().max(300).nullable().optional(),
  // فیلد واحد پول دستگاه حذف شد (OQ-11 = ب) — نگاه کن به توضیح مشابه در route.ts
  timeoutSeconds: z.number().int().min(5).max(600).optional(),
  isActive: z.boolean().optional(),
  isDefault: z.boolean().optional(),
})

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny
  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const existing = await db.cardReaderTerminal.findFirst({ where: { id, organizationId } })
  if (!existing) return jsonError('ترمینال یافت نشد', 404)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = terminalUpdateSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const { authToken, ...rest } = parsed.data

  const driver = rest.driver ?? existing.driver
  const host = rest.host !== undefined ? rest.host : existing.host
  if ((driver === 'HTTP_JSON' || driver === 'TCP_RAW') && !host) {
    return jsonError('برای درایور شبکه‌ای، آدرس IP دستگاه الزامی است', 422)
  }

  const updated = await db.$transaction(async (tx) => {
    if (rest.isDefault) {
      await tx.cardReaderTerminal.updateMany({
        where: { organizationId, isDefault: true, NOT: { id } },
        data: { isDefault: false },
      })
    }
    return tx.cardReaderTerminal.update({
      where: { id },
      data: {
        ...rest,
        // فقط اگر مقدار واقعی فرستاده شده باشد توکن عوض می‌شود
        ...(authToken ? { authToken } : {}),
      },
      select: TERMINAL_SELECT,
    })
  })

  return NextResponse.json({ success: true, data: updated })
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny
  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const existing = await db.cardReaderTerminal.findFirst({ where: { id, organizationId } })
  if (!existing) return jsonError('ترمینال یافت نشد', 404)

  // ترمینالی که پرداختی به نامش ثبت شده حذف نمی‌شود — تاریخچهٔ مالی نباید سوراخ شود.
  // به‌جایش غیرفعال می‌شود.
  const paymentCount = await db.payment.count({ where: { cardReaderTerminalId: id } })
  if (paymentCount > 0) {
    const deactivated = await db.cardReaderTerminal.update({
      where: { id },
      data: { isActive: false, isDefault: false },
      select: TERMINAL_SELECT,
    })
    return NextResponse.json({
      success: true,
      data: deactivated,
      message: `این ترمینال ${paymentCount} پرداخت ثبت‌شده دارد، پس حذف نشد و فقط غیرفعال شد.`,
    })
  }

  await db.cardReaderTerminal.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
