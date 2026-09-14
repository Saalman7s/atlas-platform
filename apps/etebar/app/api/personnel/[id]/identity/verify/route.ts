import { NextRequest, NextResponse } from 'next/server'
import type { AtlasRole } from '@atlas/auth'
import { db } from '@/lib/db'
import { clientIp, getOrgFilter, jsonError, requireSession } from '@/lib/api-helpers'
import { getIdentityStatus } from '@/lib/identity/status'
import { verifyPersonnel } from '@/lib/identity/verify-personnel'
import { identityOutcomeMessage } from '@/lib/identity/messages'
import { IDENTITY_ADMIN_ROLES } from '@/lib/identity/settings'
import { normalizeNationalCode, toJalaliBirthDate } from '@atlas/kyc/utils'

/**
 * POST /api/personnel/[id]/identity/verify — دکمهٔ «استعلام مجدد» پنل مدیر (IDENTITY_VERIFICATION.md §۷.۷).
 * فقط وقتی رکورد تأییدنشده یا خطا خورده — روی رکورد تأییدشده رد می‌شود (دکمه در UI غیرفعال است).
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!IDENTITY_ADMIN_ROLES.includes(user.role as AtlasRole)) return jsonError('شما دسترسی لازم برای این عملیات را ندارید', 403)

  const organizationId = getOrgFilter(user)
  const { id } = await params
  const personnel = await db.personnel.findFirst({ where: { id, organizationId: organizationId ?? undefined, deletedAt: null } })
  if (!personnel) return jsonError('پرسنل یافت نشد', 404)

  if (getIdentityStatus(personnel) === 'VERIFIED') {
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
  })

  if (outcome.code === 'NAME_MISMATCH') {
    await db.personnel.update({ where: { id: personnel.id }, data: { identityReviewStatus: 'NEEDS_REVIEW' } })
  }

  if (outcome.code !== 'VERIFIED') {
    const { message, httpStatus } = identityOutcomeMessage(outcome)
    return NextResponse.json({ success: false, error: outcome.code, message }, { status: httpStatus })
  }

  const updated = await db.personnel.update({
    where: { id: personnel.id },
    data: {
      identityVerifiedAt: new Date(),
      identityVerifiedNationalCode: normalizeNationalCode(personnel.nationalCode),
      identityVerifiedBirthDate: toJalaliBirthDate(personnel.birthDate),
      mobileVerifiedAt: new Date(),
      mobileVerifiedNumber: personnel.mobile,
      mobileVerifiedNationalCode: normalizeNationalCode(personnel.nationalCode),
    },
  })

  return NextResponse.json({ success: true, data: { identityVerifiedAt: updated.identityVerifiedAt } })
}
