import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession } from '@/lib/api-helpers'
import { SHARE_UNIT_PRICE_RIAL } from '@/lib/utils/shares'

const FULL_ACCESS_ROLES = ['SUPER_ADMIN', 'ADMIN', 'OPERATOR', 'ORGANIZATION_ADMIN']

/**
 * GET /api/shares/stats
 * آمار کلی سهامداران — فقط مدیر
 */
export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!FULL_ACCESS_ROLES.includes(user.role)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)

  const where = {
    ...(organizationId ? { organizationId } : {}),
    quantity: { gt: 0 },
  }

  const [totalShareholders, aggregate, shareholders] = await Promise.all([
    db.share.count({ where }),
    db.share.aggregate({ where, _sum: { quantity: true } }),
    db.share.findMany({ where, select: { personnelId: true } }),
  ])

  const totalShares = aggregate._sum.quantity ?? 0
  const totalValueRial = totalShares * SHARE_UNIT_PRICE_RIAL

  const personnelIds = shareholders.map((s) => s.personnelId)
  const personnel = await db.personnel.findMany({
    where: { id: { in: personnelIds } },
    select: { id: true, employmentType: true },
  })

  const byType = { PERMANENT: 0, CONTRACT: 0, THIRD_PARTY: 0 }
  for (const p of personnel) {
    if (p.employmentType && p.employmentType in byType) {
      byType[p.employmentType as keyof typeof byType] += 1
    }
  }

  return NextResponse.json({
    success: true,
    data: {
      totalShareholders,
      totalShares,
      totalValueRial,
      byType,
    },
  })
}
