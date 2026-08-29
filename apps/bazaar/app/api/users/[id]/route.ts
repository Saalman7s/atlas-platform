// فقط SUPER_ADMIN — بند ۴ و ۵ فاز ۶
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireSession, requireSuperAdmin } from '../../products/_helpers'

const patchSchema = z.object({
  name: z.string().trim().min(2, 'نام حداقل ۲ کاراکتر').optional(),
  phone: z.string().regex(/^09\d{9}$/, 'شماره موبایل باید با ۰۹ شروع شود و ۱۱ رقم باشد').optional().nullable(),
  role: z.enum(['SUPER_ADMIN', 'ADMIN', 'OPERATOR']).optional(),
  isActive: z.boolean().optional(),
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

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireSuperAdmin(user)
  if (deny) return deny

  const { id } = await params

  let body: unknown
  try { body = await req.json() } catch { return jsonError('بدنهٔ درخواست نامعتبر است', 400) }

  const parsed = patchSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  const target = await db.user.findUnique({ where: { id }, select: { id: true, role: true, isActive: true, name: true } })
  if (!target) return jsonError('کاربر یافت نشد', 404)

  // ⚠️ محافظ حیاتی: آخرین SUPER_ADMIN فعال نباید بتواند خودش را غیرفعال یا تنزل نقش دهد
  const isDowngrade = data.role !== undefined && data.role !== 'SUPER_ADMIN' && target.role === 'SUPER_ADMIN'
  const isDeactivate = data.isActive === false && target.isActive === true && target.role === 'SUPER_ADMIN'

  if (isDowngrade || isDeactivate) {
    const activeSuperAdminCount = await db.user.count({
      where: { role: 'SUPER_ADMIN', isActive: true },
    })
    if (activeSuperAdminCount <= 1) {
      return jsonError(
        'نمی‌توان آخرین مدیر ارشد فعال را غیرفعال یا تنزل نقش داد — سیستم قفل می‌شود',
        409,
      )
    }
  }

  // کاربر نمی‌تواند نقش خودش را بالاتر ببرد
  if (data.role !== undefined && id === user.id && data.role === 'SUPER_ADMIN' && user.role !== 'SUPER_ADMIN') {
    return jsonError('نمی‌توانید نقش خودتان را ارتقا دهید', 403)
  }

  const updated = await db.user.update({
    where: { id },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.phone !== undefined ? { phone: data.phone } : {}),
      ...(data.role !== undefined ? { role: data.role } : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
    },
    select: userSelect,
  })

  console.log('[users] ویرایش کاربر', {
    by: user.id,
    target: id,
    changes: data,
    at: new Date().toISOString(),
  })

  return NextResponse.json({ success: true, data: updated })
}
