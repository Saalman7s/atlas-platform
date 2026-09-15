import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession, toDecimalString } from '@/lib/api-helpers'
import { buildPersonFieldsOr, mergeSearchOr } from '@/lib/search/prisma-search'
import { SHARE_UNIT_PRICE_RIAL } from '@/lib/utils/shares'
import { identityFilterWhere } from '@/lib/personnel/identity-display'
import { getIdentityStatus, type IdentitySnapshotPersonnel } from '@/lib/identity/status'

const FULL_ACCESS_ROLES = ['SUPER_ADMIN', 'ADMIN', 'OPERATOR', 'ORGANIZATION_ADMIN']

const SORTABLE_FIELDS = new Set(['quantity', 'createdAt', 'membershipNumber'])

/**
 * GET /api/shares
 * لیست صفحه‌بندی‌شده‌ی سهامداران — فقط مدیر
 */
export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!FULL_ACCESS_ROLES.includes(user.role)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)

  const sp = req.nextUrl.searchParams
  const page = parseInt(sp.get('page') ?? '1')
  const limit = parseInt(sp.get('limit') ?? '20')
  const search = sp.get('search') ?? ''
  const sortByRaw = sp.get('sortBy') ?? 'quantity'
  const sortBy = SORTABLE_FIELDS.has(sortByRaw) ? sortByRaw : 'quantity'
  const sortOrder = sp.get('sortOrder') === 'asc' ? 'asc' : 'desc'

  // Share has no Prisma relation to Personnel (only a personnelId scalar), so
  // name/code search — and the «احراز هویت» filter (§۷.۷) — has to resolve matching
  // personnel IDs first, then intersect them if both are active.
  let personnelIdFilter: string[] | null = null
  const personSearchOr = mergeSearchOr(buildPersonFieldsOr(search))
  if (personSearchOr) {
    const matches = await db.personnel.findMany({
      where: { ...(organizationId ? { organizationId } : {}), ...personSearchOr },
      select: { id: true },
    })
    personnelIdFilter = matches.map((p) => p.id)
  }

  const identity = sp.get('identity')
  const identityWhere = identityFilterWhere(identity)
  if (Object.keys(identityWhere).length > 0) {
    const matches = await db.personnel.findMany({
      where: { ...(organizationId ? { organizationId } : {}), ...identityWhere },
      select: { id: true },
    })
    const ids = new Set(matches.map((p) => p.id))
    personnelIdFilter = personnelIdFilter ? personnelIdFilter.filter((id) => ids.has(id)) : [...ids]
  }

  const where = {
    ...(organizationId ? { organizationId } : {}),
    quantity: { gt: 0 },
    ...(personnelIdFilter ? { personnelId: { in: personnelIdFilter } } : {}),
  }

  const [shares, total] = await Promise.all([
    db.share.findMany({
      where,
      // membershipNumber از تهی صعودی مرتب نمی‌شود؛ سهامداران بدون شماره (در انتظار تأیید) انتهای لیست بمانند
      orderBy:
        sortBy === 'membershipNumber'
          ? [{ membershipNumber: { sort: sortOrder, nulls: 'last' } }]
          : { [sortBy]: sortOrder },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.share.count({ where }),
  ])

  const personnelIds = shares.map((s) => s.personnelId)
  const personnel = await db.personnel.findMany({
    where: { id: { in: personnelIds } },
    select: {
      id: true, firstName: true, lastName: true, personnelCode: true,
      nationalCode: true, birthDate: true, mobile: true,
      identityVerifiedAt: true, identityVerifiedNationalCode: true, identityVerifiedBirthDate: true,
      mobileVerifiedAt: true, mobileVerifiedNumber: true, mobileVerifiedNationalCode: true,
      identityReviewStatus: true,
    },
  })
  const personnelMap = new Map(personnel.map((p) => [p.id, p]))

  const items = shares.map((s) => {
    const p = personnelMap.get(s.personnelId) ?? null
    return {
      id: s.id,
      personnelId: s.personnelId,
      personnel: p ? { firstName: p.firstName, lastName: p.lastName, personnelCode: p.personnelCode } : null,
      quantity: s.quantity,
      totalValue: toDecimalString(s.quantity * SHARE_UNIT_PRICE_RIAL),
      createdAt: s.createdAt,
      identityStatus: p ? getIdentityStatus(p as IdentitySnapshotPersonnel) : 'UNVERIFIED',
      // §۶ تب «سهامداران»: شمارهٔ عضویت + ویرایش محل خدمت/سهام اولیه
      membershipNumber: s.membershipNumber,
      workPlace: s.workPlace,
      initialQuantity: toDecimalString(s.initialQuantity),
    }
  })

  return NextResponse.json({
    success: true,
    data: {
      items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    },
  })
}
