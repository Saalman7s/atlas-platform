// Source: apps/etebar/app/api/users/[id]/route.ts (pattern), adapted for barname Branch model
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

  const branch = await db.branch.findFirst({ where: scoped(carrierId, { id }) })
  if (!branch) return NextResponse.json({ error: 'شعبه یافت نشد' }, { status: 404 })

  const body = await req.json()
  const name = (body.name ?? branch.name).trim()
  const cityId = (body.cityId ?? branch.cityId).trim()
  const numberPrefix = (body.numberPrefix ?? branch.numberPrefix).trim()

  if (!name) return NextResponse.json({ error: 'نام شعبه الزامی است', field: 'name' }, { status: 400 })
  if (!numberPrefix) return NextResponse.json({ error: 'پیشوند شماره الزامی است', field: 'numberPrefix' }, { status: 400 })

  // If changing numberPrefix, check for existing waybills — cannot change once waybills exist
  if (numberPrefix !== branch.numberPrefix) {
    const hasWaybills = await db.waybill.findFirst({ where: { originBranchId: id } })
    if (hasWaybills) {
      return NextResponse.json({ error: 'تغییر پیشوند شعبه‌ای که بارنامه دارد مجاز نیست', field: 'numberPrefix' }, { status: 409 })
    }
    const dupPrefix = await db.branch.findFirst({ where: { numberPrefix, NOT: { id } } })
    if (dupPrefix) return NextResponse.json({ error: 'این پیشوند شماره قبلاً استفاده شده است', field: 'numberPrefix' }, { status: 409 })
  }

  if (cityId !== branch.cityId) {
    const city = await db.city.findFirst({ where: scoped(carrierId, { id: cityId }) })
    if (!city) return NextResponse.json({ error: 'شهر معتبر نیست', field: 'cityId' }, { status: 400 })
  }

  const updated = await db.$transaction(async (tx) => {
    const result = await tx.branch.update({
      where: { id },
      data: { name, cityId, numberPrefix },
      select: { id: true, name: true, numberPrefix: true, carrierId: true, cityId: true, createdAt: true, city: { select: { id: true, name: true } } },
    })
    await logActivity(tx, {
      userId: user.id,
      userEmail: user.email ?? user.phone ?? user.id,
      action: 'UPDATE',
      entity: 'Branch',
      entityId: id,
      description: `ویرایش شعبه: ${name}`,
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

  const branch = await db.branch.findFirst({
    where: scoped(carrierId, { id }),
    select: { id: true, name: true, _count: { select: { users: true, originWaybills: true } } },
  })
  if (!branch) return NextResponse.json({ error: 'شعبه یافت نشد' }, { status: 404 })
  if (branch._count.users > 0 || branch._count.originWaybills > 0) {
    return NextResponse.json({ error: 'ابتدا کاربران و بارنامه‌های این شعبه را جابجا کنید' }, { status: 409 })
  }

  await db.$transaction(async (tx) => {
    await tx.branch.delete({ where: { id } })
    await logActivity(tx, {
      userId: user.id,
      userEmail: user.email ?? user.phone ?? user.id,
      action: 'DELETE',
      entity: 'Branch',
      entityId: id,
      description: `حذف شعبه: ${branch.name}`,
      carrierId,
    })
  })

  return NextResponse.json({ success: true })
}
