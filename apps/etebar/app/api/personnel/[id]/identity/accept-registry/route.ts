import { NextRequest, NextResponse } from 'next/server'
import type { AtlasRole } from '@atlas/auth'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession } from '@/lib/api-helpers'
import { IDENTITY_ADMIN_ROLES } from '@/lib/identity/settings'
import { normalizeNationalCode } from '@atlas/kyc/utils'

/**
 * POST /api/personnel/[id]/identity/accept-registry — «اعمال نام ثبت احوال» روی رکورد
 * `NEEDS_REVIEW` (IDENTITY_VERIFICATION.md §۷.۷). نام/نام‌خانوادگی/نام‌پدر از آخرین چک
 * `NATIONAL_IDENTITY` با outcome=`MATCHED` می‌آید؛ snapshot کامل می‌شود و به `RESOLVED` می‌رود.
 */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!IDENTITY_ADMIN_ROLES.includes(user.role as AtlasRole)) return jsonError('شما دسترسی لازم برای این عملیات را ندارید', 403)

  const organizationId = getOrgFilter(user)
  const { id } = await params
  const personnel = await db.personnel.findFirst({ where: { id, organizationId: organizationId ?? undefined, deletedAt: null } })
  if (!personnel) return jsonError('پرسنل یافت نشد', 404)
  if (personnel.identityReviewStatus !== 'NEEDS_REVIEW') return jsonError('این رکورد نیازمند بررسی نیست', 400)

  const [lastIdentityMatch, lastMobileMatch] = await Promise.all([
    db.identityCheck.findFirst({
      where: { personnelId: personnel.id, type: 'NATIONAL_IDENTITY', outcome: 'MATCHED' },
      orderBy: { createdAt: 'desc' },
    }),
    db.identityCheck.findFirst({
      where: { personnelId: personnel.id, type: 'MOBILE_OWNERSHIP', outcome: 'MATCHED' },
      orderBy: { createdAt: 'desc' },
    }),
  ])
  if (!lastIdentityMatch || !lastIdentityMatch.registryFirstName || !lastIdentityMatch.registryLastName) {
    return jsonError('چک موفق ثبت احوال برای این رکورد یافت نشد', 400)
  }

  const updated = await db.$transaction(async (tx) => {
    const result = await tx.personnel.update({
      where: { id: personnel.id },
      data: {
        firstName: lastIdentityMatch.registryFirstName!,
        lastName: lastIdentityMatch.registryLastName!,
        fatherName: lastIdentityMatch.registryFatherName ?? personnel.fatherName,
        identityReviewStatus: 'RESOLVED',
        identityReviewNote: null,
        identityVerifiedAt: new Date(),
        identityVerifiedNationalCode: normalizeNationalCode(lastIdentityMatch.nationalCode),
        identityVerifiedBirthDate: lastIdentityMatch.birthDate,
        ...(lastMobileMatch
          ? {
              mobileVerifiedAt: new Date(),
              mobileVerifiedNumber: lastMobileMatch.mobile,
              mobileVerifiedNationalCode: normalizeNationalCode(lastMobileMatch.nationalCode),
            }
          : {}),
      },
    })
    await tx.activityLog.create({
      data: {
        userId: user.id,
        userEmail: user.email ?? '',
        action: 'UPDATE',
        entity: 'Personnel',
        entityId: personnel.id,
        description: `اعمال نام ثبت احوال («${lastIdentityMatch.registryFirstName} ${lastIdentityMatch.registryLastName}») و رفع نیاز به بررسی`,
      },
    })
    return result
  })

  return NextResponse.json({ success: true, data: { firstName: updated.firstName, lastName: updated.lastName } })
}
