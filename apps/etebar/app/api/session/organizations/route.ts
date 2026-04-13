import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSession } from '@/lib/api-helpers'

export async function GET() {
  const user = await requireSession()
  if (!user) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 401 })
  }

  const items = await db.organization.findMany({
    where: user.role === 'SUPER_ADMIN' ? { isActive: true } : { id: user.organizationId ?? '', isActive: true },
    select: { id: true, name: true, code: true },
    orderBy: { name: 'asc' },
  })

  return NextResponse.json({
    success: true,
    data: {
      items,
      currentOrganizationId: user.organizationId ?? null,
      canSwitch: user.role === 'SUPER_ADMIN',
    },
  })
}
