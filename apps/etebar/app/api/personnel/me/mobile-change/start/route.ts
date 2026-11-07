import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { clientIp, jsonError, requireSession } from '@/lib/api-helpers'
import { mobileChangeStartSchema } from '@/lib/validations/personnel-auth'
import { sendOTP } from '@/lib/otp'
import { isIdentityCurrent } from '@/lib/identity/status'
import { verifyPersonnel } from '@/lib/identity/verify-personnel'
import { identityOutcomeMessage } from '@/lib/identity/messages'
import { getTenantName } from '@/lib/organization/tenant-name'
import { isConflictMobileVerified } from '@/lib/identity/mobile-conflict'

const MAX_ATTEMPTS_PER_DAY = 3

/**
 * POST /api/personnel/me/mobile-change/start (IDENTITY_VERIFICATION.md §۷.۶)
 * پیش‌شرط: کد ملی رکورد از قبل با ثبت احوال تأیید شده باشد — شاهکار روی کد ملی تأییدنشده
 * معنا ندارد. همیشه enforce (تصمیم صریح کاربر برای تغییر شماره، نه یک مسیر پس‌زمینه).
 */
export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const personnel = await db.personnel.findFirst({
    where: {
      OR: [...(user.phone ? [{ mobile: user.phone }] : []), ...(user.email ? [{ email: user.email }] : [])],
      deletedAt: null,
    },
  })
  if (!personnel) return jsonError('اطلاعات پرسنلی شما یافت نشد', 404)
  if (!personnel.nationalCode || !isIdentityCurrent(personnel)) {
    return jsonError('ابتدا باید کد ملی شما با ثبت احوال تأیید شده باشد', 400)
  }

  const parsed = mobileChangeStartSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)
  const { newMobile, consent } = parsed.data

  if (newMobile === personnel.mobile) return jsonError('این شماره همان شمارهٔ فعلی شماست', 400)

  // ETB-M15-06 تصمیم ۱ — پیش‌پر تأییدنشدهٔ یک Personnel دیگر مانع نیست (وقتی شاهکار این شماره را
  // برای این کد ملی تأیید کرد، `confirm` آن پیش‌پر را پاک می‌کند)؛ فقط برخورد با شمارهٔ واقعاً
  // تأییدشده مسدود می‌شود — زودتر از ارسال پیامک، نه بعدش
  const [dupUser, dupPersonnel] = await Promise.all([
    db.user.findFirst({ where: { phone: newMobile } }),
    db.personnel.findFirst({
      where: { mobile: newMobile, deletedAt: null, id: { not: personnel.id } },
      select: { id: true, mobile: true, mobileVerifiedAt: true, mobileVerifiedNumber: true },
    }),
  ])
  if (dupUser || (dupPersonnel && isConflictMobileVerified(dupPersonnel))) {
    return jsonError('این شماره موبایل قبلاً برای حساب دیگری ثبت شده است', 409)
  }

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000)
  const attempts = await db.identityCheck.count({
    where: { personnelId: personnel.id, context: 'MOBILE_CHANGE', createdAt: { gte: since } },
  })
  if (attempts >= MAX_ATTEMPTS_PER_DAY) {
    return jsonError('تعداد تلاش‌های تغییر شماره امروز تمام شده — فردا دوباره تلاش کنید', 429)
  }

  const outcome = await verifyPersonnel({
    context: 'MOBILE_CHANGE',
    mode: 'enforce',
    personnelId: personnel.id,
    organizationId: personnel.organizationId,
    actorUserId: user.id,
    ipAddress: clientIp(req),
    consent,
    nationalCode: personnel.nationalCode,
    mobile: newMobile,
    birthDate: personnel.birthDate ?? new Date(0),
    checks: ['MOBILE_OWNERSHIP'],
    rateLimit: true,
  })

  if (outcome.code !== 'VERIFIED') {
    const { message, httpStatus } = identityOutcomeMessage(outcome, await getTenantName(personnel.organizationId))
    return NextResponse.json({ success: false, error: outcome.code, message }, { status: httpStatus })
  }

  const otpResult = await sendOTP(newMobile)
  if (!otpResult.ok) return jsonError(otpResult.error, 400)

  return NextResponse.json({ success: true, expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString() })
}
