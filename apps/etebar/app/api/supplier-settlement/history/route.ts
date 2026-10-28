import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { FULL_ACCESS_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.organizationId) {
      return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 401 })
    }
    if (!FULL_ACCESS_ROLES.includes(session.user.role as AtlasRole)) {
      return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 })
    }

    const { organizationId } = session.user

    // لیست تاریخچه تسویه فروشگاه‌ها با join به Supplier
    const history = await db.supplierSettlement.findMany({
      where: {
        organizationId,
      },
      orderBy: [
        { period: 'desc' },
        { createdAt: 'desc' },
      ],
      include: {
        supplier: {
          select: {
            name: true,
            code: true,
          },
        },
      },
    })

    return NextResponse.json({ data: history })
  } catch (error) {
    console.error('Error fetching supplier settlement history:', error)
    return NextResponse.json(
      { error: 'خطا در دریافت تاریخچه' },
      { status: 500 }
    )
  }
}
