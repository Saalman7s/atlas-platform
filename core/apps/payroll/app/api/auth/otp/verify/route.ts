import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@etebar/database'
import { createPersonnelToken } from '@/lib/auth-personnel'

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { mobile, code } = body

  if (!mobile || !code) {
    return NextResponse.json({ error: 'موبایل و کد تأیید الزامی هستند' }, { status: 400 })
  }

  const otp = await prisma.oTP.findFirst({
    where: {
      mobile,
      code,
      isUsed: false,
      expiresAt: { gte: new Date() },
    },
    orderBy: { createdAt: 'desc' },
  })

  if (!otp) {
    await prisma.oTP.updateMany({
      where: { mobile, isUsed: false },
      data: { attempts: { increment: 1 } },
    })
    return NextResponse.json({ error: 'کد تأیید نامعتبر یا منقضی شده است' }, { status: 401 })
  }

  if (otp.attempts >= 3) {
    return NextResponse.json(
      { error: 'تعداد تلاش بیش از حد. کد جدید درخواست کنید' },
      { status: 429 }
    )
  }

  await prisma.oTP.update({ where: { id: otp.id }, data: { isUsed: true } })

  const personnel = await prisma.payrollPersonnel.findUnique({
    where: { mobile },
    include: { contract: { select: { id: true, name: true, city: true } } },
  })
  if (!personnel) return NextResponse.json({ error: 'پرسنل یافت نشد' }, { status: 404 })

  const token = await createPersonnelToken({
    personnelId: personnel.id,
    mobile: personnel.mobile,
    role: 'PERSONNEL',
  })

  const response = NextResponse.json({
    success: true,
    personnel: {
      id: personnel.id,
      firstName: personnel.firstName,
      lastName: personnel.lastName,
      contract: personnel.contract,
    },
  })

  response.cookies.set('personnel_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60,
    path: '/',
  })

  return response
}
