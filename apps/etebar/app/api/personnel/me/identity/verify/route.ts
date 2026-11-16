import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { clientIp, jsonError, requireSession } from '@/lib/api-helpers'
import { identitySelfVerifySchema } from '@/lib/validations/personnel-auth'
import { verifyPersonnel } from '@/lib/identity/verify-personnel'
import { identityOutcomeMessage } from '@/lib/identity/messages'
import { getTenantName } from '@/lib/organization/tenant-name'
import { isIdentityCurrent, isMobileCurrent, isNationalCodeLocked } from '@/lib/identity/status'
import { normalizeNationalCode } from '@atlas/kyc/utils'
import { applyVerifiedIdentity } from '@/lib/identity/apply-verification-db'
import { getSabtAhvalLockStatus, SABT_AHVAL_LOCK_MESSAGE } from '@/lib/identity/sabt-ahval-lock'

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

  // my-shares-v2 §۱.۶ + ETB-M24: کد ملی احرازشده را فقط مدیر عوض می‌کند — به‌محض تأیید **هرکدام**
  // از شاهکار/ثبت احوال قفل است (کد ملی بین دو چک مشترک است)، نه فقط ثبت احوال؛ وگرنه کسی که
  // سیم‌کارتش را از دست داده و فقط ثبت احوالش تأیید شده بود می‌توانست کد ملیِ تأییدشده را عوض کند
  if (isNationalCodeLocked(personnel) && normalizeNationalCode(nationalCode) !== normalizeNationalCode(personnel.nationalCode ?? '')) {
    return jsonError('کد ملی احرازشده را فقط مدیر می‌تواند تغییر دهد', 409)
  }

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000)
  const attempts = await db.identityCheck.count({
    where: { personnelId: personnel.id, context: 'PROFILE', createdAt: { gte: since } },
  })
  if (attempts >= MAX_ATTEMPTS_PER_DAY * 2) {
    // هر تلاش تا دو ردیف (شاهکار + ثبت احوال) ثبت می‌کند
    return jsonError('تعداد تلاش‌های مجاز امروز تمام شده — فردا دوباره تلاش کنید', 429)
  }

  // قفل تلاش‌های self-service ثبت احوال (درخواست سعید) — دائمی، جدا از سقف روزانهٔ بالا؛ فقط
  // مدیر با دکمهٔ «ریست شمارنده» در پنل جزئیات پرسنل بازش می‌کند
  const sabtAhvalLock = await getSabtAhvalLockStatus({ nationalCode, personnelId: personnel.id })
  if (sabtAhvalLock.locked) {
    return NextResponse.json({ success: false, error: 'SABT_AHVAL_LOCKED', message: SABT_AHVAL_LOCK_MESSAGE }, { status: 423 })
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
    // رفع بن‌بست §۵.۱ SHAREHOLDER_REGISTER.md: سهامدار قدیمی که سیم‌کارتش منتقل شده باید بتواند
    // کد ملی‌اش را با ثبت احوال تأیید کند حتی اگر شاهکار (شماره‌ی هنوز ثبت‌نشده) رد شود — تا
    // isIdentityCurrent باز شود و مسیر «تغییر موبایل خودش» (که این پیش‌شرط را می‌خواهد) باز شود.
    continueAfterMobileFailure: true,
  })

  if (outcome.identityCheck.status === 'FAILED' && outcome.code === 'NAME_MISMATCH') {
    await db.personnel.update({ where: { id: personnel.id }, data: { identityReviewStatus: 'NEEDS_REVIEW' } })
  }

  // ثبت احوال هم موفق نبود — همان رفتار قبل، خطای کامل برگردان
  if (outcome.identityCheck.status !== 'VERIFIED') {
    const { message, httpStatus } = identityOutcomeMessage(outcome, await getTenantName(personnel.organizationId))
    return NextResponse.json({ success: false, error: outcome.code, message }, { status: httpStatus })
  }

  // ثبت احوال تأیید شد — snapshot هویت نوشته می‌شود؛ snapshot موبایل فقط اگر شاهکار هم موفق بود
  const updated = await applyVerifiedIdentity({
    personnel,
    actor: { id: user.id, email: user.email ?? '' },
    input: {
      nationalCode,
      birthDate,
      mobile: outcome.mobileCheck.status === 'VERIFIED' ? mobile : null,
      registry: outcome.identityCheck.registryPerson ?? null,
    },
  })

  // «NOT_OWNED»/«FAILED» یعنی شاهکار واقعاً رد شد یا خطا خورد؛ «SKIPPED» (مثلاً moبایل از قبل
  // تأییدشده بود و دوباره چک نشد) مشکلی نیست — هشدار فقط برای شکست واقعی
  if (outcome.mobileCheck.status === 'NOT_OWNED' || outcome.mobileCheck.status === 'FAILED') {
    return NextResponse.json({
      success: true,
      data: { identityVerifiedAt: updated.identityVerifiedAt },
      warning: 'MOBILE_NOT_OWNED',
      message: 'کد ملی شما با ثبت احوال تأیید شد؛ اما شمارهٔ موبایل واردشده به نام خودتان نیست — از «تغییر شمارهٔ موبایل» برای ثبت شمارهٔ جدید استفاده کنید.',
    })
  }

  return NextResponse.json({ success: true, data: { identityVerifiedAt: updated.identityVerifiedAt } })
}
