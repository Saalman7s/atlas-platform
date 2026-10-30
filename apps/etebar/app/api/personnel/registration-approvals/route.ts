import { NextRequest, NextResponse } from 'next/server'
import type { AtlasRole } from '@atlas/auth'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession } from '@/lib/api-helpers'
import { IDENTITY_ADMIN_ROLES } from '@/lib/identity/settings'

/**
 * GET /api/personnel/registration-approvals
 * فهرست پرسنلی که `registrationApprovalStatus = PENDING` هستند، مرتب بر
 * `registrationRequestedAt` صعودی. فقط `IDENTITY_ADMIN_ROLES` (§۷.۷).
 *
 * registration-v2 کارت ۰۷.
 */
export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!IDENTITY_ADMIN_ROLES.includes(user.role as AtlasRole)) {
    return jsonError('شما دسترسی لازم برای این عملیات را ندارید', 403)
  }

  const orgFilter = getOrgFilter(user)

  const items = await db.personnel.findMany({
    where: {
      registrationApprovalStatus: 'PENDING',
      deletedAt: null,
      ...(orgFilter ? { organizationId: orgFilter } : {}),
    },
    orderBy: { registrationRequestedAt: 'asc' },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      registryFirstName: true,
      registryLastName: true,
      nationalCode: true,
      mobile: true,
      birthDate: true,
      registrationRequestedAt: true,
      identityVerifiedAt: true,
    },
  })

  return NextResponse.json({ success: true, data: items })
}
