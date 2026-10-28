import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { clientIp, jsonError } from '@/lib/api-helpers'
import { personnelVerifySchema } from '@/lib/validations/personnel-auth'
import { personnelNameMatches } from '@/lib/utils/personnel-name-match'
import { getEnrollmentSettings, isRegistrationClosed, enrollmentClosedMessage, enrollmentClosedResponse } from '@/lib/settings/enrollment-deadline'
import { getIdentityModeRegistration } from '@/lib/identity/settings'
import { isIdentityCurrent, isMobileCurrent } from '@/lib/identity/status'
import { verifyPersonnel } from '@/lib/identity/verify-personnel'
import { identityOutcomeMessage } from '@/lib/identity/messages'
import { getTenantName } from '@/lib/organization/tenant-name'

/**
 * POST /api/auth/personnel/verify
 * مرحله‌ی ۱ ثبت‌نام پرسنل: بررسی وجود پرسنل + احراز هویت زحل (IDENTITY_VERIFICATION.md §۷.۳)
 * - mode=CODE: کد پرسنلی + نام (رسمی/قراردادی) — کد ملی هم اجباری شد
 * - mode=NATIONAL: کد ملی + نام (ارکان ثالث — معمولاً کد پرسنلی داخلی ندارند)
 *
 * موبایل دیگر شرط جستجو نیست — چون بسیاری از رکوردها موقع ایمپورت موبایل نداشتند؛
 * نام برای تایید هویت استفاده می‌شود و اگر Personnel.mobile از قبل خالی باشد، در
 * POST /api/auth/personnel/register همین موبایل روی رکورد ثبت می‌شود.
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

  const { mobile, firstName, lastName, nationalCode, birthDate, consent } = parsed.data
  const identifierWhere = parsed.data.mode === 'CODE'
    ? { personnelCode: parsed.data.personnelCode }
    : { nationalCode: parsed.data.nationalCode }

  const personnel = await db.personnel.findFirst({
    where: { ...identifierWhere, deletedAt: null },
    include: { organization: { select: { name: true } } },
  })

  if (!personnel || !personnelNameMatches(firstName, lastName, personnel.firstName, personnel.lastName)) {
    return NextResponse.json({ success: false, error: 'PERSONNEL_NOT_FOUND' }, { status: 404 })
  }
  if (personnel.status === 'INACTIVE') {
    return NextResponse.json({ success: false, error: 'PERSONNEL_INACTIVE' }, { status: 403 })
  }
  if (personnel.userId) {
    return NextResponse.json({ success: false, error: 'ALREADY_REGISTERED' }, { status: 409 })
  }
  // اگر رکورد از قبل موبایل ثبت‌شده دارد، باید با موبایل واردشده یکسان باشد — کسی نمی‌تواند
  // صرفاً با دانستن نام و کد، موبایل رکورد یک نفر دیگر را overwrite کند
  if (personnel.mobile && personnel.mobile !== mobile) {
    return NextResponse.json({ success: false, error: 'MOBILE_MISMATCH' }, { status: 409 })
  }
  // رکورد بدون کد ملی (مثلاً یکی از ۵ ردیف بدون کد ملی لیست رسمی): کد ملی ورودی نباید مال
  // Personnel دیگری در همان سازمان باشد — جلوی جعل هویت با دانستن فقط کد پرسنلی و نام همکار
  if (!personnel.nationalCode) {
    const dupNational = await db.personnel.findFirst({
      where: { organizationId: personnel.organizationId, nationalCode, deletedAt: null, id: { not: personnel.id } },
      select: { id: true },
    })
    if (dupNational) return NextResponse.json({ success: false, error: 'PERSONNEL_NOT_FOUND' }, { status: 404 })
  } else if (personnel.nationalCode !== nationalCode) {
    return NextResponse.json({ success: false, error: 'PERSONNEL_NOT_FOUND' }, { status: 404 })
  }

  const mode = await getIdentityModeRegistration()
  if (mode !== 'off') {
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
      recordFirstName: personnel.firstName,
      recordLastName: personnel.lastName,
      mobileAlreadyCurrent: isMobileCurrent({ ...personnel, mobile, nationalCode }),
      identityAlreadyCurrent: isIdentityCurrent({ ...personnel, nationalCode, birthDate }),
      rateLimit: true,
    })

    if (mode === 'enforce' && outcome.code !== 'VERIFIED') {
      if (outcome.code === 'NAME_MISMATCH') {
        await db.personnel.update({ where: { id: personnel.id }, data: { identityReviewStatus: 'NEEDS_REVIEW' } })
      }
      const { message, httpStatus } = identityOutcomeMessage(outcome, await getTenantName(personnel.organizationId))
      return NextResponse.json({ success: false, error: outcome.code, message }, { status: httpStatus })
    }
  }

  return NextResponse.json({
    success: true,
    personnelId: personnel.id,
    firstName: personnel.firstName,
    lastName: personnel.lastName,
    organizationName: personnel.organization.name,
    // برای UI فاز ۵ — پیام غیبت پیشاپیش در مرحلهٔ ۳ نشان داده می‌شود (§۷.۳)؛ منبع مرجع همچنان
    // پاسخ `register` (`signInBlocked`) است، این فیلد فقط برای اطلاع‌رسانی زودهنگام است.
    attendanceStatus: personnel.attendanceStatus,
  })
}
