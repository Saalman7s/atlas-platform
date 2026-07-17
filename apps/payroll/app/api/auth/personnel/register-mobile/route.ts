import { NextRequest, NextResponse } from 'next/server'
import { db as prisma } from '@/lib/db'
import { z } from 'zod'

const registerMobileSchema = z.object({
  nationalCode: z.string().regex(/^\d{10}$/, 'کد ملی باید 10 رقم باشد'),
  personnelCode: z.string().min(1, 'کد پرسنلی الزامی است'),
  mobile: z.string().regex(/^09\d{9}$/, 'شماره موبایل باید 11 رقم و با 09 شروع شود'),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const validatedData = registerMobileSchema.parse(body)
    const { nationalCode, personnelCode, mobile } = validatedData

    // Rate limiting: max 5 attempts in 15 minutes
    const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000)
    const recentAttempts = await prisma.oTP.count({
      where: { 
        nationalCode, 
        createdAt: { gte: fifteenMinutesAgo } 
      },
    })
    if (recentAttempts >= 5) {
      return NextResponse.json(
        { error: 'تعداد تلاش بیش از حد. لطفاً ۱۵ دقیقه صبر کنید' },
        { status: 429 }
      )
    }

    // Find personnel by nationalCode
    const personnel = await prisma.payrollPersonnel.findFirst({
      where: { nationalCode, deletedAt: null },
    })

    if (!personnel) {
      return NextResponse.json(
        { error: 'پرسنلی با این کد ملی یافت نشد' },
        { status: 404 }
      )
    }

    if (!personnel.isActive) {
      return NextResponse.json(
        { error: 'حساب کاربری غیرفعال است' },
        { status: 403 }
      )
    }

    // Verify personnelCode matches
    if (personnel.personnelCode !== personnelCode) {
      return NextResponse.json(
        { error: 'کد پرسنلی صحیح نیست' },
        { status: 400 }
      )
    }

    // Check if personnel already has a mobile
    if (personnel.mobile) {
      return NextResponse.json(
        { error: 'شماره موبایل قبلاً ثبت شده است' },
        { status: 400 }
      )
    }

    // Check if mobile is already used by another (active) personnel
    const existingMobile = await prisma.payrollPersonnel.findFirst({
      where: { mobile, deletedAt: null },
    })

    if (existingMobile) {
      return NextResponse.json(
        { error: 'این شماره موبایل قبلاً برای پرسنل دیگری ثبت شده است' },
        { status: 409 }
      )
    }

    // Update personnel with new mobile
    await prisma.payrollPersonnel.update({
      where: { id: personnel.id },
      data: { mobile },
    })

    return NextResponse.json({
      success: true,
      message: 'شماره موبایل با موفقیت ثبت شد',
      personnelId: personnel.id,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      const firstError = error.issues[0]
      return NextResponse.json(
        { error: firstError?.message || 'داده‌های ورودی نامعتبر است' },
        { status: 400 }
      )
    }

    console.error('[Register Mobile] Error:', error)
    return NextResponse.json(
      { error: 'خطایی در سرور رخ داد' },
      { status: 500 }
    )
  }
}
