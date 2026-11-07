// فاز ۱۱ — مدیریت ترمینال‌های کارتخوان. خواندن برای هر کاربر (صفحهٔ فروش باید بداند
// کدام دستگاه‌ها فعال‌اند)، نوشتن فقط برای مدیر.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'

/**
 * ⚠️ `authToken` عمداً در هیچ پاسخی برنمی‌گردد. کلید مشترک دستگاه رمزنگاری‌نشده در
 * دیتابیس است (تصمیم باز — در docs/bazaar/NOTES ثبت شده)؛ دست‌کم از مرز API بیرون نمی‌رود.
 */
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

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = await getOrgFilter(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const items = await db.cardReaderTerminal.findMany({
    where: { organizationId },
    select: TERMINAL_SELECT,
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
  })

  return NextResponse.json({ success: true, data: items })
}

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === '' ? null : v))
    .nullable()
    .optional()

const terminalCreateSchema = z.object({
  name: z.string().trim().min(1, 'نام ترمینال الزامی است').max(80),
  driver: z.enum(['MANUAL', 'MOCK', 'HTTP_JSON', 'TCP_RAW']),
  host: optionalText(120),
  port: z.number().int().min(1).max(65535).nullable().optional(),
  terminalCode: optionalText(40),
  merchantCode: optionalText(40),
  authToken: optionalText(300),
  // فیلد واحد پول دستگاه حذف شد (OQ-11 = ب) — دستگاه همیشه ریال می‌گیرد. zod به‌طور
  // پیش‌فرض کلیدهای ناشناخته را strip می‌کند، پس یک کلاینت قدیمی که هنوز آن فیلد را
  // می‌فرستد ۴۲۲/۵۰۰ نمی‌گیرد، فقط آن کلید نادیده گرفته می‌شود.
  timeoutSeconds: z.number().int().min(5, 'حداقل ۵ ثانیه').max(600, 'حداکثر ۶۰۰ ثانیه'),
  isActive: z.boolean(),
  isDefault: z.boolean(),
})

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

  const parsed = terminalCreateSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  if ((data.driver === 'HTTP_JSON' || data.driver === 'TCP_RAW') && !data.host) {
    return jsonError('برای درایور شبکه‌ای، آدرس IP دستگاه الزامی است', 422)
  }

  const existing = await db.cardReaderTerminal.findFirst({
    where: { organizationId, name: data.name },
  })
  if (existing) return jsonError('ترمینالی با این نام قبلاً ثبت شده است', 409)

  // فقط یک ترمینال می‌تواند پیش‌فرض باشد
  const created = await db.$transaction(async (tx) => {
    if (data.isDefault) {
      await tx.cardReaderTerminal.updateMany({
        where: { organizationId, isDefault: true },
        data: { isDefault: false },
      })
    }
    return tx.cardReaderTerminal.create({
      data: { ...data, organizationId },
      select: TERMINAL_SELECT,
    })
  })

  return NextResponse.json({ success: true, data: created }, { status: 201 })
}
