// Source: apps/etebar/app/api/users/[id]/route.ts (pattern), adapted for barname City model
import { NextRequest, NextResponse } from 'next/server'
import { currentUser } from '@atlas/auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { getCarrierId, scoped } from '@/lib/server/tenant'
import { logActivity } from '@/lib/server/activity-log'
import type { Role } from '@prisma/barname-client'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser(authOptions)
  const role = user?.role as Role | undefined
  if (!user || role !== 'SYSTEM_ADMIN') {
    return NextResponse.json({ error: 'دسترسی ندارید' }, { status: 403 })
  }
  const carrierId = getCarrierId({ carrierId: user.organizationId })
  const { id } = await params

  const city = await db.city.findFirst({ where: scoped(carrierId, { id }) })
  if (!city) return NextResponse.json({ error: 'شهر یافت نشد' }, { status: 404 })

  const body = await req.json()
  const name = (body.name ?? '').trim()
  if (!name) return NextResponse.json({ error: 'نام شهر الزامی است' }, { status: 400 })

  const dup = await db.city.findFirst({ where: scoped(carrierId, { name, NOT: { id } }) })
  if (dup) return NextResponse.json({ error: 'شهری با این نام از قبل ثبت شده است', field: 'name' }, { status: 409 })

  const updated = await db.$transaction(async (tx) => {
    const result = await tx.city.update({
      where: { id },
      data: { name },
      select: { id: true, name: true, carrierId: true, createdAt: true },
    })
    await logActivity(tx, {
      userId: user.id,
      userEmail: user.email ?? user.phone ?? user.id,
      action: 'UPDATE',
      entity: 'City',
      entityId: id,
      description: `ویرایش شهر: ${name}`,
      carrierId,
    })
    return result
  })

  return NextResponse.json(updated)
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser(authOptions)
  const role = user?.role as Role | undefined
  if (!user || role !== 'SYSTEM_ADMIN') {
    return NextResponse.json({ error: 'دسترسی ندارید' }, { status: 403 })
  }
  const carrierId = getCarrierId({ carrierId: user.organizationId })
  const { id } = await params

  const city = await db.city.findFirst({ where: scoped(carrierId, { id }), select: { id: true, name: true, _count: { select: { branches: true } } } })
  if (!city) return NextResponse.json({ error: 'شهر یافت نشد' }, { status: 404 })
  if (city._count.branches > 0) {
    return NextResponse.json({ error: 'ابتدا شعب این شهر را حذف کنید' }, { status: 409 })
  }

  await db.$transaction(async (tx) => {
    await tx.city.delete({ where: { id } })
    await logActivity(tx, {
      userId: user.id,
      userEmail: user.email ?? user.phone ?? user.id,
      action: 'DELETE',
      entity: 'City',
      entityId: id,
      description: `حذف شهر: ${city.name}`,
      carrierId,
    })
  })

  return NextResponse.json({ success: true })
}
