import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { isCreditLocked, creditModuleDisabledResponse } from '@/lib/credit-module'
import { FULL_ACCESS_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.organizationId) {
      return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 401 })
    }
    if (await isCreditLocked(session.user)) return creditModuleDisabledResponse()
    if (!FULL_ACCESS_ROLES.includes(session.user.role as AtlasRole)) {
      return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 })
    }

    const { organizationId } = session.user

    // لیست تاریخچه export های حقوق
    const history = await db.payrollExport.findMany({
      where: {
        organizationId,
      },
      orderBy: [
        { period: 'desc' },
        { createdAt: 'desc' },
      ],
      select: {
        id: true,
        period: true,
        itemCount: true,
        totalAmount: true,
        createdAt: true,
      },
    })

    return NextResponse.json({ data: history })
  } catch (error) {
    console.error('Error fetching payroll export history:', error)
    return NextResponse.json(
      { error: 'خطا در دریافت تاریخچه' },
      { status: 500 }
    )
  }
}
