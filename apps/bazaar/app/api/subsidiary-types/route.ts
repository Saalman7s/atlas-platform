// فاز ۲۴ گام ۱ / کارت ۵ — بُعدهای تفصیلی شناور (ت۶: فقط اسکیما و اتصال در گام ۱،
// CRUD کامل ردیف‌های SubsidiaryAccount کار گام ۵ است — این مسیر فقط «نوع بُعد» را
// مدیریت می‌کند، نه ردیف‌های واقعی مشتری/تأمین‌کننده).
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { subsidiaryTypeApiSchema } from '../../(protected)/accounting/chart-of-accounts/lib/validation'
import { getOrgFilter, jsonError, requireAdmin, requireOrgId, requireSession, slugify } from '@/lib/api-helpers'

export async function GET(_req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await getOrgFilter(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const items = await db.subsidiaryType.findMany({
    where: { organizationId },
    orderBy: { name: 'asc' },
  })

  return NextResponse.json({ success: true, data: { items } })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = subsidiaryTypeApiSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  // key عمداً از روی slugify نام مشتق می‌شود، نه از الفبای فارسی خام — یکتایی سازمانی
  // روی همین ستون است (schema.prisma @@unique([organizationId, key]))
  const key = (data.key?.trim() || slugify(data.name) || data.name).toUpperCase().replace(/-/g, '_')

  const existing = await db.subsidiaryType.findFirst({ where: { organizationId, key } })
  if (existing) return jsonError(`بُعد تفصیلی با کلید «${key}» قبلاً برای این سازمان ثبت شده است`, 409)

  const existingName = await db.subsidiaryType.findFirst({
    where: { organizationId, name: { equals: data.name, mode: 'insensitive' } },
  })
  if (existingName) return jsonError(`بُعد تفصیلی با نام «${data.name}» قبلاً ثبت شده است`, 409)

  try {
    const subsidiaryType = await db.subsidiaryType.create({
      data: { organizationId, key, name: data.name },
    })
    return NextResponse.json({ success: true, data: subsidiaryType }, { status: 201 })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return jsonError(`بُعد تفصیلی «${data.name}» قبلاً برای این سازمان ثبت شده است`, 409)
    }
    throw error
  }
}
