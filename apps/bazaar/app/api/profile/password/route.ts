// تغییر رمز خود کاربر — هر کاربر لاگین‌کرده (بند ۴ فاز ۶)
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireSession } from '../../products/_helpers'

const schema = z.object({
  currentPassword: z.string().min(1, 'رمز فعلی الزامی است'),
  newPassword: z.string().min(6, 'رمز جدید حداقل ۶ کاراکتر'),
})

export async function PATCH(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  let body: unknown
  try { body = await req.json() } catch { return jsonError('بدنهٔ درخواست نامعتبر است', 400) }

  const parsed = schema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)

  const dbUser = await db.user.findUnique({ where: { id: user.id }, select: { id: true, password: true } })
  if (!dbUser) return jsonError('کاربر یافت نشد', 404)

  const bcrypt = await import('bcryptjs')
  const match = await bcrypt.compare(parsed.data.currentPassword, dbUser.password)
  if (!match) return jsonError('رمز فعلی اشتباه است', 400)

  const hashed = await bcrypt.hash(parsed.data.newPassword, 10)
  await db.user.update({ where: { id: user.id }, data: { password: hashed } })

  return NextResponse.json({ success: true })
}
