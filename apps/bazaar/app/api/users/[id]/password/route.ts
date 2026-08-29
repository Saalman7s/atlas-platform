// بازنشانی رمز توسط SUPER_ADMIN — بند ۴ فاز ۶
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireSession, requireSuperAdmin } from '../../../products/_helpers'

const schema = z.object({ password: z.string().min(6, 'رمز عبور حداقل ۶ کاراکتر') })

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireSuperAdmin(user)
  if (deny) return deny

  const { id } = await params

  let body: unknown
  try { body = await req.json() } catch { return jsonError('بدنهٔ درخواست نامعتبر است', 400) }

  const parsed = schema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)

  const target = await db.user.findUnique({ where: { id }, select: { id: true } })
  if (!target) return jsonError('کاربر یافت نشد', 404)

  const bcrypt = await import('bcryptjs')
  const hashed = await bcrypt.hash(parsed.data.password, 10)

  await db.user.update({ where: { id }, data: { password: hashed } })

  console.log('[users] بازنشانی رمز', { by: user.id, target: id, at: new Date().toISOString() })

  return NextResponse.json({ success: true })
}
