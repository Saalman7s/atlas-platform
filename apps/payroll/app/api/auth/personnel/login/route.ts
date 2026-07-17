import { NextRequest, NextResponse } from 'next/server'
import { db as prisma } from '@/lib/db'
import { createPersonnelToken } from '@/lib/auth-personnel'

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { nationalCode } = body

  if (!nationalCode || !/^\d{10}$/.test(nationalCode)) {
    return NextResponse.json({ error: 'کد ملی معتبر نیست (باید 10 رقم باشد)' }, { status: 400 })
  }

  const personnel = await prisma.payrollPersonnel.findFirst({
    where: { nationalCode, deletedAt: null },
    include: { contract: true }
  })
  
  if (!personnel) {
    return NextResponse.json({ error: 'پرسنلی با این کد ملی یافت نشد' }, { status: 404 })
  }
  
  if (!personnel.isActive) {
    return NextResponse.json({ error: 'حساب کاربری غیرفعال است' }, { status: 403 })
  }

  const token = await createPersonnelToken({
    personnelId: personnel.id,
    nationalCode: personnel.nationalCode,
    role: 'PERSONNEL',
  })

  const response = NextResponse.json({ 
    success: true, 
    message: 'ورود موفق',
    personnel: {
      id: personnel.id,
      firstName: personnel.firstName,
      lastName: personnel.lastName,
      contractName: personnel.contract.name
    }
  })
  
  response.cookies.set('personnel_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: '/',
  })

  return response
}
