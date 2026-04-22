import { NextRequest, NextResponse } from 'next/server'
import { db as prisma } from '@/lib/db'
import { signPersonnelToken } from '@/lib/auth-personnel'

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { nationalCode, code } = body

  if (!nationalCode || !code) {
    return NextResponse.json({ error: 'کد ملی و کد تأیید الزامی است' }, { status: 400 })
  }

  const otp = await prisma.oTP.findFirst({
    where: { nationalCode, code, isUsed: false },
    orderBy: { createdAt: 'desc' },
  })

  if (!otp) {
    return NextResponse.json({ error: 'کد تأیید نامعتبر است' }, { status: 400 })
  }

  if (new Date() > otp.expiresAt) {
    return NextResponse.json({ error: 'کد تأیید منقضی شده است' }, { status: 400 })
  }

  if (otp.attempts >= 3) {
    return NextResponse.json({ error: 'تعداد تلاش بیش از حد' }, { status: 429 })
  }

  await prisma.oTP.update({
    where: { id: otp.id },
    data: { isUsed: true },
  })

  const personnel = await prisma.payrollPersonnel.findUnique({ where: { nationalCode } })
  if (!personnel) {
    return NextResponse.json({ error: 'پرسنل یافت نشد' }, { status: 404 })
  }

  const token = signPersonnelToken({
    personnelId: personnel.id,
    nationalCode: personnel.nationalCode,
    name: `${personnel.firstName} ${personnel.lastName}`,
  })

  const response = NextResponse.json({ success: true, message: 'ورود موفق' })
  response.cookies.set('personnel-token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: '/',
  })

  return response
}
