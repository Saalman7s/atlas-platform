import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession, toDecimalString } from '@/lib/api-helpers'
import { buildPersonFieldsOr, mergeSearchOr } from '@/lib/search/prisma-search'
import { SHARE_UNIT_PRICE_RIAL } from '@/lib/utils/shares'

const FULL_ACCESS_ROLES = ['SUPER_ADMIN', 'ADMIN', 'OPERATOR', 'ORGANIZATION_ADMIN']

const SORTABLE_FIELDS = new Set(['quantity', 'createdAt'])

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
  // name/code search has to resolve matching personnel IDs first.
  let searchPersonnelIds: string[] | null = null
  const personSearchOr = mergeSearchOr(buildPersonFieldsOr(search))
  if (personSearchOr) {
    const matches = await db.personnel.findMany({
      where: { ...(organizationId ? { organizationId } : {}), ...personSearchOr },
      select: { id: true },
    })
    searchPersonnelIds = matches.map((p) => p.id)
  }

  const where = {
    ...(organizationId ? { organizationId } : {}),
    quantity: { gt: 0 },
    ...(searchPersonnelIds ? { personnelId: { in: searchPersonnelIds } } : {}),
  }

  const [shares, total] = await Promise.all([
    db.share.findMany({
      where,
      orderBy: { [sortBy]: sortOrder },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.share.count({ where }),
  ])

  const personnelIds = shares.map((s) => s.personnelId)
  const personnel = await db.personnel.findMany({
    where: { id: { in: personnelIds } },
    select: { id: true, firstName: true, lastName: true, personnelCode: true },
  })
  const personnelMap = new Map(personnel.map((p) => [p.id, p]))

  const items = shares.map((s) => ({
    id: s.id,
    personnelId: s.personnelId,
    personnel: personnelMap.get(s.personnelId) ?? null,
    quantity: s.quantity,
    totalValue: toDecimalString(s.quantity * SHARE_UNIT_PRICE_RIAL),
    createdAt: s.createdAt,
  }))

  return NextResponse.json({
    success: true,
    data: {
      items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    },
  })
}
