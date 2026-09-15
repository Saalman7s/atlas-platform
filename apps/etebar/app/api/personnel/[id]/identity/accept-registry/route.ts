import { NextRequest, NextResponse } from 'next/server'
import type { AtlasRole } from '@atlas/auth'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession } from '@/lib/api-helpers'
import { IDENTITY_ADMIN_ROLES } from '@/lib/identity/settings'
import { registryFromCheck } from '@/lib/identity/apply-verification'
import { applyVerifiedIdentity } from '@/lib/identity/apply-verification-db'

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

  if (!lastIdentityMatch.birthDate) return jsonError('چک موفق ثبت احوال برای این رکورد یافت نشد', 400)

  // نام نرمال روی رکورد + نسخهٔ خام در registry* + User.name + ActivityLog تغییر نام — همان مسیر بقیهٔ احرازها
  const updated = await applyVerifiedIdentity({
    personnel,
    actor: { id: user.id, email: user.email ?? '' },
    input: {
      nationalCode: lastIdentityMatch.nationalCode,
      birthDate: lastIdentityMatch.birthDate,
      mobile: lastMobileMatch?.mobile ?? null,
      registry: registryFromCheck(lastIdentityMatch),
    },
    extraData: { identityReviewStatus: 'RESOLVED', identityReviewNote: null },
  })

  return NextResponse.json({ success: true, data: { firstName: updated.firstName, lastName: updated.lastName } })
}
