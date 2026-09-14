import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { clientIp, jsonError, requireSession } from '@/lib/api-helpers'
import { identitySelfVerifySchema } from '@/lib/validations/personnel-auth'
import { verifyPersonnel } from '@/lib/identity/verify-personnel'
import { identityOutcomeMessage } from '@/lib/identity/messages'
import { isIdentityCurrent, isMobileCurrent } from '@/lib/identity/status'
import { jalaliBirthDateToGregorian } from '@/lib/identity/jalali-birth-date'
import { normalizeNationalCode, toJalaliBirthDate } from '@atlas/kyc/utils'

/**
 * POST /api/personnel/me/identity/verify (IDENTITY_VERIFICATION.md §۷.۵)
 * برای کسانی که قبل از این فیچر ثبت‌نام کرده‌اند — استعلام با ورود، همیشه به‌صورت آنی
 * (بدون توجه به `identity_mode_registration`/`identity_mode_share_purchase`؛ یک عمل صریح
 * کاربر است). سقف ۳ بار در ۲۴ ساعت برای هر پرسنل.
 */
const MAX_ATTEMPTS_PER_DAY = 3

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const personnel = await db.personnel.findFirst({
    where: {
      OR: [
        ...(user.phone ? [{ mobile: user.phone }] : []),
        ...(user.email ? [{ email: user.email }] : []),
      ],
      deletedAt: null,
    },
  })
  if (!personnel) return jsonError('اطلاعات پرسنلی شما یافت نشد', 404)

  const parsed = identitySelfVerifySchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)
  const { nationalCode, birthDate, mobile, consent } = parsed.data

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000)
  const attempts = await db.identityCheck.count({
    where: { personnelId: personnel.id, context: 'PROFILE', createdAt: { gte: since } },
  })
  if (attempts >= MAX_ATTEMPTS_PER_DAY * 2) {
    // هر تلاش تا دو ردیف (شاهکار + ثبت احوال) ثبت می‌کند
    return jsonError('تعداد تلاش‌های مجاز امروز تمام شده — فردا دوباره تلاش کنید', 429)
  }

  const outcome = await verifyPersonnel({
    context: 'PROFILE',
    mode: 'enforce',
    personnelId: personnel.id,
    organizationId: personnel.organizationId,
    actorUserId: user.id,
    ipAddress: clientIp(req),
    consent,
    nationalCode,
    mobile,
    birthDate,
    recordFirstName: personnel.firstName,
    recordLastName: personnel.lastName,
    // «قبلاً تأیید شده» (تصمیم ۵) — اگر همین کد ملی/موبایل/تاریخ تولد از قبل snapshot دارد،
    // دوباره هزینه نمی‌شود؛ resubmit با همان مقادیر صفر فراخوانی provider دارد (سناریوی ۱۵)
    mobileAlreadyCurrent: isMobileCurrent({ ...personnel, nationalCode, mobile }),
    identityAlreadyCurrent: isIdentityCurrent({ ...personnel, nationalCode, birthDate }),
  })

  if (outcome.code === 'NAME_MISMATCH') {
    await db.personnel.update({ where: { id: personnel.id }, data: { identityReviewStatus: 'NEEDS_REVIEW' } })
  }

  if (outcome.code !== 'VERIFIED') {
    const { message, httpStatus } = identityOutcomeMessage(outcome)
    return NextResponse.json({ success: false, error: outcome.code, message }, { status: httpStatus })
  }

  const jalaliBirthDate = toJalaliBirthDate(birthDate)
  const updated = await db.personnel.update({
    where: { id: personnel.id },
    data: {
      nationalCode: normalizeNationalCode(nationalCode),
      birthDate: jalaliBirthDateToGregorian(birthDate),
      // فقط اگر خالی بود — نام پدر رکورد، ورودی خودِ کاربر نیست، نباید بدون دلیل بازنویسی شود
      fatherName: personnel.fatherName ?? outcome.registryPerson?.fatherName ?? undefined,
      identityVerifiedAt: new Date(),
      identityVerifiedNationalCode: normalizeNationalCode(nationalCode),
      identityVerifiedBirthDate: jalaliBirthDate,
      mobileVerifiedAt: new Date(),
      mobileVerifiedNumber: mobile,
      mobileVerifiedNationalCode: normalizeNationalCode(nationalCode),
    },
  })

  return NextResponse.json({ success: true, data: { identityVerifiedAt: updated.identityVerifiedAt } })
}
