import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import crypto from 'crypto'
import { db } from '@/lib/db'
import { jsonError } from '@/lib/api-helpers'
import { retiredPersonnelRegisterSchema } from '@/lib/validations/personnel-auth'
import { verifyOTP } from '@/lib/otp'
import { getIdentityModeRegistration } from '@/lib/identity/settings'
import { isIdentityCurrent, isMobileCurrent } from '@/lib/identity/status'
import { wasRecentlyVerified } from '@/lib/identity/verify-personnel'
import { jalaliBirthDateToGregorian } from '@/lib/identity/jalali-birth-date'
import {
  registryFromCheck,
  registryFullName,
  registryNameChangeDescription,
  verifiedPersonnelData,
  type RegistryNames,
} from '@/lib/identity/apply-verification'
import { toJalaliBirthDate } from '@atlas/kyc/utils'
import { getEnrollmentSettings, isRegistrationClosed, enrollmentClosedMessage, enrollmentClosedResponse } from '@/lib/settings/enrollment-deadline'

/**
 * POST /api/auth/personnel/retired/register
 * مرحله‌ی ۳: تایید OTP + ایجاد User و اتصال به Personnelِ ساخته‌شده در مرحله‌ی ۱.
 * رمز عبور اختیاریه — اگه وارد نشه، یک رمز تصادفی (غیرقابل‌حدس) ذخیره می‌شه
 * چون فیلد password در User اجباریه؛ این فرد همیشه با OTP وارد می‌شه.
 *
 * snapshot احراز هویت این‌جا نوشته می‌شود، مثل ثبت‌نام شاغل (§۷.۳/۷.۴) — چک `create` بدون
 * `personnelId` لاگ شده (رکورد بعد از چک ساخته می‌شود)، پس این‌جا فقط با کد ملی/موبایل/تاریخ
 * تولد جست‌وجو می‌شود، نه personnelId.
 */
export async function POST(req: NextRequest) {
  // گیت مهلت ثبت‌نام — مرحله‌ی نهایی ثبت‌نام بازنشستگان (سرور مرجع اصلی)
  const enrollmentSettings = await getEnrollmentSettings()
  if (isRegistrationClosed(enrollmentSettings)) {
    return enrollmentClosedResponse(enrollmentClosedMessage(enrollmentSettings))
  }

  const body = await req.json().catch(() => null)
  const parsed = retiredPersonnelRegisterSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const { personnelId, mobile, otpCode, password, birthDate } = parsed.data

  const personnel = await db.personnel.findUnique({ where: { id: personnelId } })
  if (!personnel || personnel.mobile !== mobile || personnel.deletedAt) {
    return jsonError('اطلاعات مطابقت ندارد', 400)
  }
  if (personnel.userId) return jsonError('این پرسنل قبلاً ثبت‌نام کرده است', 409)
  if (!personnel.nationalCode) return jsonError('اطلاعات مطابقت ندارد', 400)

  const otpResult = await verifyOTP(mobile, otpCode)
  if (!otpResult.ok) return jsonError(otpResult.error, 400)

  const existingUser = await db.user.findFirst({ where: { phone: mobile } })
  if (existingUser) return jsonError('این شماره موبایل قبلاً در سامانه ثبت شده است', 409)

  const mode = await getIdentityModeRegistration()
  const nationalCode = personnel.nationalCode
  const jalaliBirthDate = toJalaliBirthDate(birthDate)
  let identityVerified = false
  let registry: RegistryNames | null = null

  if (mode !== 'off') {
    const alreadyCurrent = isIdentityCurrent({ ...personnel, birthDate }) && isMobileCurrent(personnel)
    if (alreadyCurrent) {
      identityVerified = true
    } else {
      const recent = await wasRecentlyVerified({
        nationalCode,
        mobile,
        jalaliBirthDate,
        context: 'REGISTER_RETIRED',
        checks: ['MOBILE_OWNERSHIP', 'NATIONAL_IDENTITY'],
      })
      identityVerified = recent.verified
      registry = recent.verified ? registryFromCheck(recent) : null
    }

    if (mode === 'enforce' && !identityVerified) {
      return jsonError('احراز هویت منقضی شده، از ابتدا شروع کنید', 400)
    }
  }

  const hasPassword = !!password
  const rawPassword = hasPassword ? password! : crypto.randomBytes(24).toString('hex')
  const hashedPassword = await bcrypt.hash(rawPassword, 12)

  const nameChange = registryNameChangeDescription(personnel, registry)

  const user = await db.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        phone: mobile,
        email: `personnel-${personnel.id}@placeholder.etebar`,
        password: hashedPassword,
        name: registryFullName(registry) ?? `${personnel.firstName} ${personnel.lastName}`,
        role: 'PERSONNEL',
        organizationId: personnel.organizationId,
      },
    })
    await tx.personnel.update({
      where: { id: personnel.id },
      data: {
        userId: created.id,
        ...(identityVerified
          ? verifiedPersonnelData({ nationalCode, birthDate, mobile, registry })
          : { birthDate: jalaliBirthDateToGregorian(birthDate) }),
      },
    })
    if (nameChange) {
      await tx.activityLog.create({
        data: { userId: created.id, userEmail: created.email, action: 'UPDATE', entity: 'Personnel', entityId: personnel.id, description: nameChange },
      })
    }
    return created
  })

  return NextResponse.json({
    success: true,
    hasPassword,
    user: { id: user.id, name: user.name, role: user.role },
  }, { status: 201 })
}
