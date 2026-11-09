// Source: apps/etebar/app/api/users/[id]/route.ts — dropped @/lib/api-helpers
import { NextRequest, NextResponse } from 'next/server'
import { currentUser } from '@atlas/auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { getCarrierId, scoped } from '@/lib/server/tenant'
import { FEATURES } from '@/config/features'
import type { Role } from '@prisma/barname-client'

function roleOf(user: { role: unknown }): Role {
  return user.role as unknown as Role
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!FEATURES.dispatch) {
    return NextResponse.json({ error: 'یافت نشد' }, { status: 404 })
  }

  const user = await currentUser(authOptions)
  if (!user) return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 401 })
  if (roleOf(user) !== 'SYSTEM_ADMIN') return NextResponse.json({ error: 'دسترسی محدود است' }, { status: 403 })

  const carrierId = getCarrierId({ carrierId: user.organizationId })
  const { id } = await params

  const existing = await db.dispatchTrip.findFirst({ where: scoped(carrierId, { id }) })
  if (!existing) return NextResponse.json({ error: 'اعزام یافت نشد' }, { status: 404 })

  await db.dispatchTrip.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
