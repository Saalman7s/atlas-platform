import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession } from '@/lib/api-helpers'

/**
 * API تاریخچه تسویه فروشگاه‌ها
 */
export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = getOrgFilter(user)

  const history = await db.supplierSettlement.findMany({
    where: {
      ...(organizationId ? { organizationId } : {}),
    },
    include: {
      supplier: {
        select: {
          id: true,
          name: true,
          code: true,
        },
      },
    },
    orderBy: [
      { period: 'desc' },
      { createdAt: 'desc' },
    ],
  })

  return NextResponse.json({ success: true, data: history })
}
