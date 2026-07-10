import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession, toDecimalString } from '@/lib/api-helpers'

const FULL_ACCESS_ROLES = ['SUPER_ADMIN', 'ADMIN', 'OPERATOR', 'ORGANIZATION_ADMIN']

/**
 * GET /api/shares
 * لیست همه‌ی سهامداران — فقط مدیر
 */
export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!FULL_ACCESS_ROLES.includes(user.role)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)

  const shares = await db.share.findMany({
    where: { ...(organizationId ? { organizationId } : {}), quantity: { gt: 0 } },
    orderBy: { quantity: 'desc' },
  })

  const personnelIds = shares.map((s) => s.personnelId)
  const personnel = await db.personnel.findMany({
    where: { id: { in: personnelIds } },
    select: { id: true, firstName: true, lastName: true, personnelCode: true },
  })
  const personnelMap = new Map(personnel.map((p) => [p.id, p]))

  const data = shares.map((s) => ({
    id: s.id,
    personnelId: s.personnelId,
    personnel: personnelMap.get(s.personnelId) ?? null,
    quantity: s.quantity,
    totalValue: toDecimalString(s.quantity * 1_000_000),
  }))

  return NextResponse.json({ success: true, data })
}
