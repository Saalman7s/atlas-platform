import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { clientIp, jsonError } from '@/lib/api-helpers'
import { retiredPersonnelCreateSchema } from '@/lib/validations/personnel-auth'
import { sendOTP } from '@/lib/otp'
import { getIdentityModeRegistration } from '@/lib/identity/settings'
import { verifyPersonnel } from '@/lib/identity/verify-personnel'
import { identityOutcomeMessage } from '@/lib/identity/messages'
import { getEnrollmentSettings, isRegistrationClosed, enrollmentClosedMessage, enrollmentClosedResponse } from '@/lib/settings/enrollment-deadline'

/**
 * POST /api/auth/personnel/retired/create
 * مرحله‌ی ۱ ثبت‌نام پرسنل بازنشسته: برخلاف پرسنل شاغل، رکورد Personnel از
 * قبل (import) وجود نداره — احراز هویت زحل *قبل* از ساخت/به‌روزرسانی رکورد انجام می‌شود
 * (IDENTITY_VERIFICATION.md §۷.۴؛ در `enforce` تا `VERIFIED` نشود رکوردی ساخته نمی‌شود)،
 * بعد OTP ارسال می‌شه. رمز عبور و اتصال User در مرحله‌ی بعد (register) انجام می‌شه.
 */
export async function POST(req: NextRequest) {
  // گیت مهلت ثبت‌نام — زودترین نقطه در مسیر ثبت‌نام بازنشستگان
  const enrollmentSettings = await getEnrollmentSettings()
  if (isRegistrationClosed(enrollmentSettings)) {
    return enrollmentClosedResponse(enrollmentClosedMessage(enrollmentSettings))
  }

  const body = await req.json().catch(() => null)
  const parsed = retiredPersonnelCreateSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const { firstName, lastName, nationalCode, mobile, birthDate, consent } = parsed.data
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

  const mode = await getIdentityModeRegistration()
  let identityVerified = false

  if (mode !== 'off') {
    const outcome = await verifyPersonnel({
      context: 'REGISTER_RETIRED',
      mode,
      personnelId: existingByMobile?.id ?? null,
      organizationId: organization.id,
      actorUserId: null,
      ipAddress: clientIp(req),
      consent,
      nationalCode,
      mobile,
      birthDate,
      // با نام ورودی کاربر — رکورد رسمی از پیش نیست تا با آن تطبیق داد (§۷.۴)
      recordFirstName: firstName,
      recordLastName: lastName,
      rateLimit: true,
    })
    identityVerified = outcome.code === 'VERIFIED'

    if (mode === 'enforce' && !identityVerified) {
      const { message, httpStatus } = identityOutcomeMessage(outcome, organization.name)
      return NextResponse.json({ success: false, error: outcome.code, message }, { status: httpStatus })
    }
  }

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
