import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { db } from '@/lib/db'
import { jsonError } from '@/lib/api-helpers'
import { personnelRegisterSchema } from '@/lib/validations/personnel-auth'
import { verifyOTP } from '@/lib/otp'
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
import { normalizeNationalCode, toJalaliBirthDate } from '@atlas/kyc/utils'
import { getEnrollmentSettings, isRegistrationClosed, enrollmentClosedMessage, enrollmentClosedResponse } from '@/lib/settings/enrollment-deadline'
import { resolveMobileConflicts, IdentityMobileConflictError } from '@/lib/identity/mobile-conflict'

/**
 * POST /api/auth/personnel/register
 * مرحله‌ی ۳ ثبت‌نام پرسنل: تایید OTP + تعیین رمز عبور + ایجاد User و اتصال به Personnel.
 *
 * snapshot احراز هویت این‌جا نوشته می‌شود (نه در `verify`) — به کلاینت اعتماد نمی‌شود؛ آخرین
 * `IdentityCheck`های `MATCHED` مطابق کد ملی/موبایل/تاریخ تولد از دیتابیس خوانده می‌شوند
 * (IDENTITY_VERIFICATION.md §۷.۳). فرد «غیبت»: ثبت‌نام کامل می‌شود ولی ورود خودکار نه.
 *
 * **انتقال حساب** (ETB-M15-06 تصمیم ۴) — اگر `personnel.userId` از قبل ست است (پرسنل قبلاً
 * ثبت‌نام کرده) و تا این‌جا رسیده‌ایم، یعنی `verify` شاهکار+ثبت‌احوال را روی موبایل **تازه** تأیید
 * کرده (`verify/route.ts`، فقط موبایلِ یکسان با قبلی زودتر رد می‌شود). این‌جا به‌جای ساخت کاربر
 * تازه، همان `User` موجود (همان سهام/سابقه) منتقل می‌شود: شماره‌ی قبلی از کار می‌افتد (`User.phone`
 * دیگر پیدایش نمی‌کند)، رمز تازه (کاربر رمز قبلی را لازم ندارد تا این احراز را رد کند).
 */
export async function POST(req: NextRequest) {
  // گیت مهلت ثبت‌نام — مرحله‌ی نهایی (سرور مرجع اصلی)
  const enrollmentSettings = await getEnrollmentSettings()
  if (isRegistrationClosed(enrollmentSettings)) {
    return enrollmentClosedResponse(enrollmentClosedMessage(enrollmentSettings))
  }

  const body = await req.json().catch(() => null)
  const parsed = personnelRegisterSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const { personnelId, mobile, otpCode, password, nationalCode, birthDate } = parsed.data

  const personnel = await db.personnel.findUnique({ where: { id: personnelId } })
  if (!personnel || personnel.deletedAt) {
    return jsonError('اطلاعات پرسنل مطابقت ندارد', 400)
  }
  const isAccountTransfer = !!personnel.userId
  // پرسنلِ از قبل ثبت‌نام‌کرده‌ای که دقیقاً همان موبایل قبلی‌اش را دوباره تایپ کرده — این فرم
  // بی‌معناست؛ `verify` همین حالت را زودتر با ALREADY_REGISTERED می‌بندد، این‌جا فقط گارد دوم است
  if (isAccountTransfer && personnel.mobile === mobile) {
    return jsonError('این پرسنل قبلاً ثبت‌نام کرده است', 409)
  }

  const otpResult = await verifyOTP(mobile, otpCode)
  if (!otpResult.ok) return jsonError(otpResult.error, 400)

  // برای انتقال حساب، کاربر مقصد خودِ همین پرسنل است (`personnel.userId`) — استثنا تا تداخل با
  // خودش گزارش نشود؛ تداخل واقعی (شماره روی کاربر دیگری) همچنان همین‌جا رد می‌شود.
  const existingUser = await db.user.findFirst({
    where: { phone: mobile, ...(isAccountTransfer ? { id: { not: personnel.userId! } } : {}) },
  })
  if (existingUser) return jsonError('این شماره موبایل قبلاً در سامانه ثبت شده است', 409)

  // احراز هویت در ثبت‌نام همیشه enforce است (PACK.md تصمیم ۵) — شرط‌های قبلی (که وابسته به
  // getIdentityModeRegistration بودند) به چک بی‌قیدوشرط تبدیل شدند.
  const jalaliBirthDate = toJalaliBirthDate(birthDate)
  let identityVerified = false
  let registry: RegistryNames | null = null

  const alreadyCurrent = isIdentityCurrent({ ...personnel, nationalCode, birthDate }) && isMobileCurrent({ ...personnel, nationalCode, mobile })
  if (alreadyCurrent) {
    identityVerified = true
  } else {
    const recent = await wasRecentlyVerified({
      personnelId: personnel.id,
      nationalCode,
      mobile,
      jalaliBirthDate,
      context: 'REGISTER',
      checks: ['MOBILE_OWNERSHIP', 'NATIONAL_IDENTITY'],
    })
    identityVerified = recent.verified
    registry = recent.verified ? registryFromCheck(recent) : null
  }

  if (!identityVerified) {
    return jsonError('احراز هویت منقضی شده، از ابتدا شروع کنید', 400)
  }

  const hashedPassword = await bcrypt.hash(password, 12)

  const nameChange = registryNameChangeDescription(personnel, registry)

  const personnelUpdateData = identityVerified
    ? verifiedPersonnelData({ nationalCode, birthDate, mobile, registry })
    : {
        nationalCode: personnel.nationalCode ?? normalizeNationalCode(nationalCode),
        birthDate: personnel.birthDate ?? jalaliBirthDateToGregorian(birthDate),
      }

  let user
  try {
    user = await db.$transaction(async (tx) => {
      // ETB-M15-06 تصمیم ۱ — موبایلِ تازه‌تأییدشده ممکن است هنوز به‌عنوان پیش‌پر روی رکورد دیگری
      // در همین سازمان نشسته باشد (مثلاً شماره‌ی همسر که ادمین برای یک نفر دیگر هم زده)؛ قبل از
      // نوشتن مقدار جدید حل می‌شود (پاک می‌شود اگر آن یکی تأییدنشده، وگرنه خطای واقعی)
      await resolveMobileConflicts(tx, {
        organizationId: personnel.organizationId,
        mobile,
        excludePersonnelId: personnel.id,
        registrantFirstName: personnel.firstName,
        registrantLastName: personnel.lastName,
        registrantBirthDate: personnel.birthDate,
      })

      if (isAccountTransfer) {
        // انتقال حساب (تصمیم ۴) — همان User موجود (همان سهام/سابقه)، نه کاربر تازه؛ شماره‌ی
        // قبلی دیگر راه ورود نیست چون `User.phone` دیگر با آن پیدا نمی‌شود
        const fullName = registryFullName(registry)
        const updated = await tx.user.update({
          where: { id: personnel.userId! },
          data: {
            phone: mobile,
            password: hashedPassword,
            ...(fullName ? { name: fullName } : {}),
          },
        })
        await tx.personnel.update({ where: { id: personnel.id }, data: { mobile, ...personnelUpdateData } })
        await tx.activityLog.create({
          data: {
            userId: updated.id,
            userEmail: updated.email,
            action: 'UPDATE',
            entity: 'Personnel',
            entityId: personnel.id,
            description: `انتقال حساب به شماره‌ی تازه با شاهکار+ثبت‌احوال (شمارهٔ قبلی: ${personnel.mobile ? `***${personnel.mobile.slice(-4)}` : 'نامشخص'})`,
          },
        })
        if (nameChange) {
          await tx.activityLog.create({
            data: { userId: updated.id, userEmail: updated.email, action: 'UPDATE', entity: 'Personnel', entityId: personnel.id, description: nameChange },
          })
        }
        return updated
      }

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
      // اگر رکورد پرسنل موقع ایمپورت موبایل نداشت، همین‌جا به رکورد متصل می‌شود. بعد از احراز موفق،
      // کد ملی/تاریخ تولد/نام همان مقدار تأییدشدهٔ ثبت احوال می‌شوند (تاریخ تولد ایمپورت‌شدهٔ متفاوت
      // وگرنه snapshot را بلافاصله باطل می‌کرد)؛ بدون احراز، فقط فیلدهای خالی پر می‌شوند.
      await tx.personnel.update({
        where: { id: personnel.id },
        data: { userId: created.id, mobile, ...personnelUpdateData },
      })
      if (nameChange) {
        await tx.activityLog.create({
          data: { userId: created.id, userEmail: created.email, action: 'UPDATE', entity: 'Personnel', entityId: personnel.id, description: nameChange },
        })
      }
      return created
    })
  } catch (err: unknown) {
    if (err instanceof IdentityMobileConflictError) return jsonError(err.message, 409)
    if (err && typeof err === 'object' && 'code' in err && err.code === 'P2002') {
      return jsonError('این شماره موبایل قبلاً برای پرسنل دیگری ثبت شده است', 409)
    }
    throw err
  }

  // فرد «غیبت» یا ثبت‌نام خارج از فهرست در انتظار تأیید مدیر: ثبت‌نام و احراز هویت کامل می‌شود
  // (User ساخته می‌شود) ولی ورود خودکار نه (§۷.۳؛ PACK.md پاسخ سعید به سؤال ۱ — «ثبت‌نام ثبت
  // می‌شود ولی فعال نیست»، نه «ثبت‌نام نمی‌شود»). تأیید ثبت‌نام اولویت دارد؛ هر دو هم‌زمان ممکن
  // است (کسی که هم غایب لیست است و هم هنوز تأیید نشده) و پاسخ باید دلیل واقعی‌تر را نشان دهد.
  const signInBlocked =
    personnel.registrationApprovalStatus === 'PENDING'
      ? ('PENDING_APPROVAL' as const)
      : personnel.attendanceStatus === 'ABSENT'
        ? ('ABSENT' as const)
        : null

  return NextResponse.json({
    success: true,
    signInBlocked,
    user: { id: user.id, name: user.name, role: user.role },
  }, { status: 201 })
}
