import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { normalizeMobile } from '@/lib/registration'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const mobile = normalizeMobile(body?.mobile)
  if (!mobile) return NextResponse.json({ error: 'شمارهٔ موبایل معتبر وارد کنید.' }, { status: 422 })

  const user = await db.user.findUnique({
    where: { phone: mobile },
    select: { id: true, isActive: true, password: true },
  })
  if (!user) return NextResponse.json({ success: true, exists: false })
  if (!user.isActive) return NextResponse.json({ error: 'حساب کاربری غیرفعال است؛ با مدیریت تماس بگیرید.' }, { status: 403 })
  return NextResponse.json({ success: true, exists: true, hasPassword: Boolean(user.password) })
}
