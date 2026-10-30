import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { clientIp, jsonError } from '@/lib/api-helpers'
import { personnelVerifySchema } from '@/lib/validations/personnel-auth'
import { getEnrollmentSettings, isRegistrationClosed, enrollmentClosedMessage, enrollmentClosedResponse } from '@/lib/settings/enrollment-deadline'
import { getIdentityModeRegistration } from '@/lib/identity/settings'
import { isIdentityCurrent, isMobileCurrent } from '@/lib/identity/status'
import { verifyPersonnel } from '@/lib/identity/verify-personnel'
import { identityOutcomeMessage } from '@/lib/identity/messages'
import { getTenantName } from '@/lib/organization/tenant-name'

/**
 * POST /api/auth/personnel/verify
 * مرحله‌ی ۱ ثبت‌نام پرسنل: بررسی وجود پرسنل + احراز هویت زحل (IDENTITY_VERIFICATION.md §۷.۳)
 *
 * registration-v2 (PACK.md تصمیم‌های ۱/۲): یک فرم برای همه — شاغل و بازنشستهٔ در فهرست. جستجو
 * فقط با کد ملی در `Personnel` (`deletedAt: null`) — نه کد پرسنلی، نه نوع استخدام. نام/
 * نام‌خانوادگی پرسیده نمی‌شود؛ از ثبت احوال می‌آید و تطبیق نام دیگر مانع ثبت‌نام نیست (تصمیم ۴).
 *
 * نتیجهٔ احراز هویت این‌جا فقط چک و لاگ می‌شود — نوشتن snapshot روی رکورد در `register` انجام
 * می‌شود (بعد از OTP؛ به کلاینت اعتماد نمی‌شود، بخش ۷.۳).
 */
export async function POST(req: NextRequest) {
  // گیت مهلت ثبت‌نام — زودترین نقطه در مسیر ثبت‌نام پرسنل شاغل
  const enrollmentSettings = await getEnrollmentSettings()
  if (isRegistrationClosed(enrollmentSettings)) {
    return enrollmentClosedResponse(enrollmentClosedMessage(enrollmentSettings))
  }

  const body = await req.json().catch(() => null)
  const parsed = personnelVerifySchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const { mobile, nationalCode, birthDate, consent } = parsed.data

  const personnel = await db.personnel.findFirst({
    where: { nationalCode, deletedAt: null },
    include: { organization: { select: { name: true } } },
  })

  if (!personnel) {
    return NextResponse.json({
      success: false,
      error: 'NOT_IN_ROSTER',
      message: 'شما در فهرست پرسنل سامانه نیستید — با مدیریت تماس بگیرید.',
    }, { status: 404 })
  }
  if (personnel.status === 'INACTIVE') {
    return NextResponse.json({ success: false, error: 'PERSONNEL_INACTIVE' }, { status: 403 })
  }
  if (personnel.userId) {
    return NextResponse.json({ success: false, error: 'ALREADY_REGISTERED' }, { status: 409 })
  }
  // اگر رکورد از قبل موبایل ثبت‌شده دارد، باید با موبایل واردشده یکسان باشد — کسی نمی‌تواند
  // صرفاً با دانستن کد ملی، موبایل رکورد یک نفر دیگر را overwrite کند
  if (personnel.mobile && personnel.mobile !== mobile) {
    return NextResponse.json({ success: false, error: 'MOBILE_MISMATCH' }, { status: 409 })
  }

  // احراز هویت در ثبت‌نام همیشه enforce است (PACK.md تصمیم ۵) — getIdentityModeRegistration
  // دیگر 'off' برنمی‌گرداند، پس شرط‌های قبلی به فراخوانی بی‌قیدوشرط تبدیل شدند.
  const mode = await getIdentityModeRegistration()
  const outcome = await verifyPersonnel({
    context: 'REGISTER',
    mode,
    personnelId: personnel.id,
    organizationId: personnel.organizationId,
    actorUserId: null,
    ipAddress: clientIp(req),
    consent,
    nationalCode,
    mobile,
    birthDate,
    // نام رکورد عمداً داده نمی‌شود — تطبیق نام دیگر مانع ثبت‌نام نیست (PACK.md تصمیم ۴)؛
    // `decide.ts` با `recordFirstName`/`recordLastName` نامعلوم همیشه `VERIFIED` برمی‌گرداند.
    mobileAlreadyCurrent: isMobileCurrent({ ...personnel, mobile, nationalCode }),
    identityAlreadyCurrent: isIdentityCurrent({ ...personnel, nationalCode, birthDate }),
    rateLimit: true,
  })

  if (outcome.code !== 'VERIFIED') {
    const { message, httpStatus } = identityOutcomeMessage(outcome, await getTenantName(personnel.organizationId))
    return NextResponse.json({ success: false, error: outcome.code, message }, { status: httpStatus })
  }

  return NextResponse.json({
    success: true,
    personnelId: personnel.id,
    organizationName: personnel.organization.name,
    // برای UI فاز ۵ — پیام غیبت پیشاپیش در مرحلهٔ ۳ نشان داده می‌شود (§۷.۳)؛ منبع مرجع همچنان
    // پاسخ `register` (`signInBlocked`) است، این فیلد فقط برای اطلاع‌رسانی زودهنگام است.
    attendanceStatus: personnel.attendanceStatus,
  })
}
