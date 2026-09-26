// Source: apps/bazaar/app/api/card-reader-terminals/[id]/route.ts (فاز ۱۱) — همان الگوی
// $transaction برای isDefault یکتا.
//
// ⚠️ عمداً بدون DELETE — «مهم #۳» در docs/bazaar/tasks/phase-24/PACK.md: «حذف دفتر در
// گام ۱ فقط isActive=false است، نه DELETE». در گام ۲ سند به دفتر وصل می‌شود و حذف سخت
// یعنی از دست دادن سند؛ غیرفعال‌سازی همین PATCH با isActive:false است.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'

const bookSetPatchSchema = z.object({
  code: z.string().trim().min(1, 'کد دفتر الزامی است').max(30, 'کد دفتر خیلی طولانی است').optional(),
  name: z.string().trim().min(1, 'نام دفتر الزامی است').optional(),
  isOfficial: z.boolean().optional(),
  note: z
    .string()
    .trim()
    .max(500, 'یادداشت خیلی طولانی است')
    .transform((v) => (v === '' ? null : v))
    .nullable()
    .optional(),
  isDefault: z.boolean().optional(),
  isActive: z.boolean().optional(),
})

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const existing = await db.bookSet.findFirst({ where: { id, organizationId } })
  if (!existing) return jsonError('دفتر یافت نشد', 404)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = bookSetPatchSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  if (Object.keys(data).length === 0) {
    return jsonError('داده‌ای برای به‌روزرسانی ارسال نشده است', 422)
  }

  if (data.code && data.code !== existing.code) {
    const conflicting = await db.bookSet.findFirst({
      where: { organizationId, code: data.code, id: { not: id } },
    })
    if (conflicting) {
      return jsonError(`کد «${data.code}» قبلاً برای دفتر «${conflicting.name}» استفاده شده است`, 409)
    }
  }

  // «مهم #۲» تقویت‌شده — دفتر پیش‌فرض همیشه دقیقاً یکی است: نه با خارج‌کردن این دفتر از
  // پیش‌فرض بدون تعیین جایگزین، نه با غیرفعال‌کردن خودِ دفتر پیش‌فرض. این دو حالت در
  // تست پذیرش کارت نیامده‌اند ولی بدون این گارد resolveActiveBookSetId می‌تواند به یک
  // سازمانِ بدون هیچ دفتر پیش‌فرضی برسد و کوکی خالی دیگر معنا نداشته باشد.
  if (data.isDefault === false && existing.isDefault) {
    return jsonError('برای خارج‌کردن این دفتر از حالت پیش‌فرض، ابتدا یک دفتر دیگر را پیش‌فرض کنید', 422)
  }
  if (data.isActive === false && existing.isDefault && data.isDefault !== true) {
    return jsonError('دفتر پیش‌فرض را نمی‌توان غیرفعال کرد — ابتدا دفتر دیگری را پیش‌فرض کنید', 422)
  }

  const scalarData: Record<string, unknown> = {}
  if (data.code !== undefined) scalarData.code = data.code
  if (data.name !== undefined) scalarData.name = data.name
  if (data.isOfficial !== undefined) scalarData.isOfficial = data.isOfficial
  if (data.note !== undefined) scalarData.note = data.note
  if (data.isActive !== undefined) scalarData.isActive = data.isActive

  try {
    const bookSet =
      data.isDefault === true
        ? await db.$transaction(async (tx) => {
            await tx.bookSet.updateMany({
              where: { organizationId, isDefault: true, NOT: { id } },
              data: { isDefault: false },
            })
            return tx.bookSet.update({ where: { id }, data: { ...scalarData, isDefault: true } })
          })
        : await db.bookSet.update({ where: { id }, data: scalarData })

    return NextResponse.json({ success: true, data: bookSet })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return jsonError(`کد «${data.code}» قبلاً برای این سازمان ثبت شده است`, 409)
    }
    throw error
  }
}
