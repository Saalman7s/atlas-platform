import { NextRequest, NextResponse } from 'next/server'
import type { AtlasRole } from '@atlas/auth'
import { db } from '@/lib/db'
import { clientIp, getOrgFilter, jsonError, requireSession } from '@/lib/api-helpers'
import { getIdentityStatus } from '@/lib/identity/status'
import { verifyPersonnel } from '@/lib/identity/verify-personnel'
import { identityOutcomeMessage } from '@/lib/identity/messages'
import { getTenantName } from '@/lib/organization/tenant-name'
import { IDENTITY_ADMIN_ROLES } from '@/lib/identity/settings'
import { applyVerifiedIdentity } from '@/lib/identity/apply-verification-db'

/**
 * POST /api/personnel/[id]/identity/verify — دکمهٔ «استعلام مجدد» پنل مدیر (IDENTITY_VERIFICATION.md §۷.۷).
 *
 * بدون `force` (رفتار پیشین، بدون تغییر): روی رکورد **کاملاً** تأییدشده رد می‌شود؛ وگرنه
 * `verifyPersonnel` خودش چکِ از قبل تأییدشده را رایگان دوباره استفاده می‌کند (تصمیم ۵) و فقط چکِ
 * ناموفق را واقعاً از provider می‌پرسد — پس تماس اینجا هیچ‌وقت یک چکِ تأییدشده را دوباره پولی
 * نمی‌کند، حتی روی رکوردهای نیمه‌تأییدشده.
 *
 * با `{ force: true }` (ETB-M24 — بعد از دیالوگ تأیید صریح در UI): حتی رکورد کاملاً تأییدشده هم
 * رد نمی‌شود و استفادهٔ دوبارهٔ رایگان هم خاموش می‌شود — یعنی واقعاً دوباره هزینه می‌شود. این تنها
 * مسیری است که اجازهٔ دوباره‌پرس‌کردن یک چکِ قفل‌شده را می‌دهد؛ خودِ دکمه بدون دیالوگ این را
 * نمی‌فرستد.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!IDENTITY_ADMIN_ROLES.includes(user.role as AtlasRole)) return jsonError('شما دسترسی لازم برای این عملیات را ندارید', 403)

  const organizationId = getOrgFilter(user)
  const { id } = await params
  const personnel = await db.personnel.findFirst({ where: { id, organizationId: organizationId ?? undefined, deletedAt: null } })
  if (!personnel) return jsonError('پرسنل یافت نشد', 404)

  const body = await req.json().catch(() => ({}))
  const force = (body as { force?: unknown })?.force === true

  if (getIdentityStatus(personnel) === 'VERIFIED' && !force) {
    return jsonError('این رکورد قبلاً تأیید شده است', 409)
  }
  if (!personnel.nationalCode || !personnel.birthDate || !personnel.mobile) {
    return jsonError('کد ملی، تاریخ تولد و موبایل رکورد باید تکمیل باشد', 400)
  }

  const outcome = await verifyPersonnel({
    context: 'ADMIN',
    mode: 'enforce',
    personnelId: personnel.id,
    organizationId: personnel.organizationId,
    actorUserId: user.id,
    ipAddress: clientIp(req),
    consent: true,
    nationalCode: personnel.nationalCode,
    mobile: personnel.mobile,
    birthDate: personnel.birthDate,
    recordFirstName: personnel.firstName,
    recordLastName: personnel.lastName,
    // رفع بن‌بست §۵.۱ SHAREHOLDER_REGISTER.md: مدیر باید بتواند snapshot هویت را تأیید کند حتی
    // وقتی شاهکار رد می‌شود (سیم‌کارت منتقل‌شده) — بعد isIdentityCurrent باز می‌شود و «تغییر
    // موبایل» خود فرد در دسترس قرار می‌گیرد.
    continueAfterMobileFailure: true,
    force,
  })

  if (outcome.identityCheck.status === 'FAILED' && outcome.code === 'NAME_MISMATCH') {
    await db.personnel.update({ where: { id: personnel.id }, data: { identityReviewStatus: 'NEEDS_REVIEW' } })
  }

  if (outcome.identityCheck.status !== 'VERIFIED') {
    const { message, httpStatus } = identityOutcomeMessage(outcome, await getTenantName(personnel.organizationId))
    return NextResponse.json({ success: false, error: outcome.code, message }, { status: httpStatus })
  }

  const updated = await applyVerifiedIdentity({
    personnel,
    actor: { id: user.id, email: user.email ?? '' },
    input: {
      nationalCode: personnel.nationalCode,
      birthDate: personnel.birthDate,
      mobile: outcome.mobileCheck.status === 'VERIFIED' ? personnel.mobile : null,
      registry: outcome.identityCheck.registryPerson ?? null,
    },
  })

  if (outcome.mobileCheck.status === 'NOT_OWNED' || outcome.mobileCheck.status === 'FAILED') {
    return NextResponse.json({
      success: true,
      data: { identityVerifiedAt: updated.identityVerifiedAt },
      warning: 'MOBILE_NOT_OWNED',
      message: 'کد ملی با ثبت احوال تأیید شد؛ اما شمارهٔ موبایل فعلی این فرد به نام خودش نیست.',
    })
  }

  return NextResponse.json({ success: true, data: { identityVerifiedAt: updated.identityVerifiedAt } })
}
