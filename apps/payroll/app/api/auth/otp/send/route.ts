import { NextRequest, NextResponse } from 'next/server'
import { db as prisma } from '@/lib/db'
import { sendOTPSMS } from '@/lib/sms'

function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { nationalCode } = body

  if (!nationalCode || !/^\d{10}$/.test(nationalCode)) {
    return NextResponse.json({ error: 'کد ملی معتبر نیست (باید 10 رقم باشد)' }, { status: 400 })
  }

  const personnel = await prisma.payrollPersonnel.findFirst({ where: { nationalCode, deletedAt: null } })
  if (!personnel) {
    return NextResponse.json({ error: 'پرسنلی با این کد ملی یافت نشد' }, { status: 404 })
  }
  if (!personnel.mobile) {
    return NextResponse.json({ 
      error: 'شماره موبایل ثبت نشده است', 
      code: 'MOBILE_NOT_REGISTERED',
      personnelId: personnel.id 
    }, { status: 400 })
  }
  if (!personnel.isActive) {
    return NextResponse.json({ error: 'حساب کاربری غیرفعال است' }, { status: 403 })
  }

  const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000)
  const recentCount = await prisma.oTP.count({
    where: { nationalCode, createdAt: { gte: tenMinutesAgo } },
  })
  if (recentCount >= 3) {
    return NextResponse.json(
      { error: 'تعداد درخواست بیش از حد. لطفاً ۱۰ دقیقه صبر کنید' },
      { status: 429 }
    )
  }

  const code = generateOTP()
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000)

  await prisma.oTP.create({ data: { nationalCode, code, expiresAt } })

  // Send SMS to personnel mobile
  const smsResult = await sendOTPSMS(personnel.mobile, code)
  
  if (!smsResult.success) {
    console.error('[OTP] Failed to send SMS:', smsResult.error)
    // Continue anyway - OTP is saved in DB
  }

  return NextResponse.json({
    success: true,
    message: 'کد تأیید به شماره موبایل شما ارسال شد',
    ...(process.env.NODE_ENV === 'development' && { code }),
  })
}
