import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError } from '@/lib/api-helpers'
import { retiredPersonnelCreateSchema } from '@/lib/validations/personnel-auth'
import { sendOTP } from '@/lib/otp'

/**
 * POST /api/auth/personnel/retired/create
 * مرحله‌ی ۱ ثبت‌نام پرسنل بازنشسته: برخلاف پرسنل شاغل، رکورد Personnel از
 * قبل (import) وجود نداره — همین‌جا با اطلاعات خودِ فرد ساخته می‌شه، بعد
 * OTP ارسال می‌شه. رمز عبور و اتصال User در مرحله‌ی بعد (register) انجام می‌شه.
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const parsed = retiredPersonnelCreateSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const { firstName, lastName, nationalCode, mobile } = parsed.data
  const personnelCode = parsed.data.personnelCode || null

  const existingByMobile = await db.personnel.findFirst({ where: { mobile, deletedAt: null } })
  if (existingByMobile?.userId) {
    return jsonError('قبلاً با این شماره موبایل ثبت‌نام شده — وارد شوید', 409)
  }
  const existingUser = await db.user.findFirst({ where: { phone: mobile } })
  if (existingUser) {
    return jsonError('قبلاً با این شماره موبایل ثبت‌نام شده — وارد شوید', 409)
  }

  // اگه یک رکورد نیمه‌کاره (بدون userId) با همین موبایل و همین کد ملی هست،
  // یعنی خودِ همین فرد قبلاً تا این مرحله اومده و ادامه نداده — همون رو
  // به‌روزرسانی می‌کنیم، نه رکورد جدید. اگه موبایل هست ولی کد ملی فرق داره،
  // یعنی این موبایل مال یک پرسنل دیگه (احتمالاً import‌شده) است — تداخل واقعیه.
  if (existingByMobile && existingByMobile.nationalCode !== nationalCode) {
    return jsonError(
      'این شماره موبایل قبلاً برای یک پرسنل دیگر در سازمان ثبت شده — اگر پرسنل رسمی/قراردادی یا ارکان ثالث هستید از ثبت‌نام پرسنل عادی استفاده کنید',
      409,
    )
  }

  const excludeId = existingByMobile?.id
  const dupNational = await db.personnel.findFirst({
    where: { nationalCode, deletedAt: null, ...(excludeId ? { id: { not: excludeId } } : {}) },
  })
  if (dupNational) return jsonError('این کد ملی قبلاً در سامانه ثبت شده است', 409)

  if (personnelCode) {
    const dupCode = await db.personnel.findFirst({
      where: { personnelCode, deletedAt: null, ...(excludeId ? { id: { not: excludeId } } : {}) },
    })
    if (dupCode) return jsonError('این کد پرسنلی قبلاً در سامانه ثبت شده است', 409)
  }

  const organization = await db.organization.findFirst({ select: { id: true, name: true } })
  if (!organization) return jsonError('سازمانی در سامانه یافت نشد — با پشتیبانی تماس بگیرید', 500)

  const personnel = existingByMobile
    ? await db.personnel.update({
        where: { id: existingByMobile.id },
        data: { firstName, lastName, personnelCode, employmentStatus: 'RETIRED' },
      })
    : await db.personnel.create({
        data: {
          organizationId: organization.id,
          firstName,
          lastName,
          nationalCode,
          personnelCode,
          mobile,
          employmentStatus: 'RETIRED',
          status: 'ACTIVE',
        },
      })

  const otpResult = await sendOTP(mobile)
  if (!otpResult.ok) return jsonError(otpResult.error, 400)

  return NextResponse.json({
    success: true,
    personnelId: personnel.id,
    firstName: personnel.firstName,
    lastName: personnel.lastName,
    organizationName: organization.name,
  })
}
