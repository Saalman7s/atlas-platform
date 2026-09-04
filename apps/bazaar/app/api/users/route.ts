// فقط SUPER_ADMIN — بند ۴ فاز ۶
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireOrgId, requireSession, requireSuperAdmin } from '@/lib/api-helpers'

const createUserSchema = z.object({
  name: z.string().trim().min(2, 'نام حداقل ۲ کاراکتر'),
  email: z.string().email('ایمیل نامعتبر'),
  phone: z.string().regex(/^09\d{9}$/, 'شماره موبایل باید با ۰۹ شروع شود و ۱۱ رقم باشد').optional().or(z.literal('')),
  password: z.string().min(6, 'رمز عبور حداقل ۶ کاراکتر'),
  role: z.enum(['SUPER_ADMIN', 'ADMIN', 'OPERATOR']),
})

const userSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  isActive: true,
  organizationId: true,
  createdAt: true,
} as const

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireSuperAdmin(user)
  if (deny) return deny

  const sp = req.nextUrl.searchParams
  const page = Math.max(1, parseInt(sp.get('page') ?? '1'))
  const limit = Math.min(50, Math.max(1, parseInt(sp.get('limit') ?? '20')))
  const search = sp.get('search')?.trim() ?? ''
  const roleFilter = sp.get('role') ?? ''

  // فاز ۱۳: فهرست کاربران به سازمان فعال محدود است — سوپرادمین با سوییچ سازمان
  // می‌بیند و در آن مدیریت می‌کند، نه همیشه سازمان خانگی خودش.
  const organizationId = await getOrgFilter(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const where = {
    organizationId,
    ...(roleFilter ? { role: roleFilter as 'SUPER_ADMIN' | 'ADMIN' | 'OPERATOR' } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' as const } },
            { email: { contains: search, mode: 'insensitive' as const } },
            { phone: { contains: search } },
          ],
        }
      : {}),
  }

  const [items, total] = await Promise.all([
    db.user.findMany({ where, select: userSelect, orderBy: { createdAt: 'asc' }, skip: (page - 1) * limit, take: limit }),
    db.user.count({ where }),
  ])

  return NextResponse.json({ success: true, data: { items, total, page, limit } })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireSuperAdmin(user)
  if (deny) return deny

  let body: unknown
  try { body = await req.json() } catch { return jsonError('بدنهٔ درخواست نامعتبر است', 400) }

  const parsed = createUserSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  // فاز ۱۳: کاربر جدید در سازمان فعال ساخته می‌شود (نه لزوماً سازمان خانگی سوپرادمین) —
  // این‌طوری سوییچ سازمان واقعاً به معنای «الان دارم برای این سازمان کار می‌کنم» است.
  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const existing = await db.user.findFirst({
    where: { OR: [{ email: data.email }, ...(data.phone ? [{ phone: data.phone }] : [])] },
    select: { id: true },
  })
  if (existing) return jsonError('ایمیل یا موبایل قبلاً ثبت شده است', 409)

  const bcrypt = await import('bcryptjs')
  const hashed = await bcrypt.hash(data.password, 10)

  const created = await db.user.create({
    data: {
      name: data.name,
      email: data.email,
      phone: data.phone || null,
      password: hashed,
      role: data.role,
      organizationId,
    },
    select: userSelect,
  })

  console.log('[users] ایجاد کاربر', { by: user.id, newUser: created.id, role: created.role, at: new Date().toISOString() })

  return NextResponse.json({ success: true, data: created }, { status: 201 })
}
