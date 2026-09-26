// Source: apps/bazaar/app/api/card-reader-terminals/route.ts (فاز ۱۱) — همان الگوی
// isDefault یکتا با $transaction، که برای دفتر حیاتی‌تر است (ت۲/«مهم #۲» در
// docs/bazaar/tasks/phase-24/PACK.md: «دفتر پیش‌فرض باید همیشه دقیقاً یکی باشد»).
//
// خواندن برای هر کاربرِ سازمان (سوییچر باید فهرست را ببیند)، نوشتن فقط ADMIN/SUPER_ADMIN.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { bookSetApiSchema } from '../../(protected)/accounting/books/lib/validation'
import { getOrgFilter, jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await getOrgFilter(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  // بدون صفحه‌بندی — تعداد دفتر هر سازمان کم است. غیرفعال‌ها هم برمی‌گردند چون صفحهٔ
  // مدیریت دفاتر باید بتواند دفتر غیرفعال را نشان بدهد (گزارش‌های تاریخی‌اش می‌مانند،
  // «مهم #۳» در pack)؛ سوییچر هدر خودش isActive را فیلتر می‌کند.
  const items = await db.bookSet.findMany({
    where: { organizationId },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
  })

  return NextResponse.json({ success: true, data: { items } })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  // مرز چندمستأجری: organizationId همیشه از سشن می‌آید، هرگز از بدنهٔ درخواست
  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = bookSetApiSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  const conflictingCode = await db.bookSet.findFirst({
    where: { organizationId, code: data.code },
  })
  if (conflictingCode) {
    return jsonError(`کد «${data.code}» قبلاً برای دفتر «${conflictingCode.name}» استفاده شده است`, 409)
  }

  const bookSetsCount = await db.bookSet.count({ where: { organizationId } })
  // «مهم #۲»: اولین دفتری که یک سازمان می‌سازد خودکار پیش‌فرض می‌شود — وگرنه
  // resolveActiveBookSetId با کوکی خالی هیچ‌چیز پیدا نمی‌کند.
  const isFirstBookSet = bookSetsCount === 0

  try {
    const bookSet = await db.$transaction(async (tx) => {
      if (!isFirstBookSet && data.isDefault) {
        await tx.bookSet.updateMany({ where: { organizationId, isDefault: true }, data: { isDefault: false } })
      }
      return tx.bookSet.create({
        data: {
          organizationId,
          code: data.code,
          name: data.name,
          isOfficial: data.isOfficial,
          note: data.note || null,
          isDefault: isFirstBookSet ? true : data.isDefault,
        },
      })
    })
    return NextResponse.json({ success: true, data: bookSet }, { status: 201 })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return jsonError(`کد «${data.code}» قبلاً برای این سازمان ثبت شده است`, 409)
    }
    throw error
  }
}
