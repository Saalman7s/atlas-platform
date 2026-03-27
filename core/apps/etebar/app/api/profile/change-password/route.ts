import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { requireAuth } from '@/lib/current-user'
import { db } from '@/lib/db'
import { changePasswordSchema } from '@/lib/validations/profile'

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth()
    const body = await req.json()
    const validated = changePasswordSchema.parse(body)

    const current = await db.user.findUnique({
      where: { id: user.id },
      select: { password: true },
    })

    if (!current?.password) {
      return NextResponse.json({ success: false, error: 'کاربر یافت نشد' }, { status: 404 })
    }

    const matches = await bcrypt.compare(validated.currentPassword, current.password)
    if (!matches) {
      return NextResponse.json({ success: false, error: 'رمز عبور فعلی صحیح نیست' }, { status: 400 })
    }

    const hashed = await bcrypt.hash(validated.newPassword, 12)
    await db.user.update({
      where: { id: user.id },
      data: { password: hashed },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    if (error instanceof Error && error.name === 'ZodError') {
      return NextResponse.json({ success: false, error: 'اطلاعات رمز عبور نامعتبر است' }, { status: 400 })
    }
    return NextResponse.json({ success: false, error: 'خطای سرور' }, { status: 500 })
  }
}
