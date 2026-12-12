import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { normalizeMobile, readPasswordResetToken } from '@/lib/registration'
import { db } from '@/lib/db'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const mobile = normalizeMobile(body?.mobile)
  const resetToken = typeof body?.resetToken === 'string' ? body.resetToken : ''
  const password = typeof body?.password === 'string' ? body.password : ''
  if (!mobile) return NextResponse.json({ error: 'شمارهٔ همراه معتبر وارد کنید.' }, { status: 422 })
  if (!resetToken) return NextResponse.json({ error: 'توکن بازنشانی معتبر نیست.' }, { status: 422 })
  if (password.length < 8) return NextResponse.json({ error: 'رمز عبور باید حداقل ۸ کاراکتر باشد.' }, { status: 422 })

  const parsed = readPasswordResetToken(resetToken)
  if (!parsed || parsed.mobile !== mobile) return NextResponse.json({ error: 'توکن بازنشانی معتبر نیست یا منقضی شده.' }, { status: 400 })

  const hashed = await bcrypt.hash(password, 10)
  const result = await db.$executeRaw`UPDATE "User" SET password = ${hashed} WHERE phone = ${mobile}`
  if (result === 0) return NextResponse.json({ error: 'کاربری با این شماره یافت نشد.' }, { status: 404 })

  return NextResponse.json({ success: true })
}
