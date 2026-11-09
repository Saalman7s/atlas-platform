// Source: apps/etebar/app/api/users/[id]/route.ts (pattern), adapted for barname Tariff model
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

  const tariff = await db.tariff.findFirst({ where: scoped(carrierId, { id }) })
  if (!tariff) return NextResponse.json({ error: 'تعرفه یافت نشد' }, { status: 404 })

  const body = await req.json()
  const perUnitAmount = parseInt(body.perUnitAmount ?? '0')
  if (isNaN(perUnitAmount) || perUnitAmount <= 0) {
    return NextResponse.json({ error: 'مبلغ تعرفه باید عدد مثبت باشد', field: 'perUnitAmount' }, { status: 400 })
  }

  // origin/dest cities are immutable after create — only perUnitAmount can change
  const updated = await db.$transaction(async (tx) => {
    const result = await tx.tariff.update({
      where: { id },
      data: { perUnitAmount },
      select: { id: true, perUnitAmount: true, carrierId: true, originCityId: true, destCityId: true, createdAt: true, originCity: { select: { id: true, name: true } }, destCity: { select: { id: true, name: true } } },
    })
    await logActivity(tx, {
      userId: user.id,
      userEmail: user.email ?? user.phone ?? user.id,
      action: 'UPDATE',
      entity: 'Tariff',
      entityId: id,
      description: `ویرایش تعرفه (مسیر ${result.originCity.name}→${result.destCity.name}): ${perUnitAmount} ریال`,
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

  const tariff = await db.tariff.findFirst({
    where: scoped(carrierId, { id }),
    select: { id: true, originCity: { select: { name: true } }, destCity: { select: { name: true } } },
  })
  if (!tariff) return NextResponse.json({ error: 'تعرفه یافت نشد' }, { status: 404 })

  await db.$transaction(async (tx) => {
    await tx.tariff.delete({ where: { id } })
    await logActivity(tx, {
      userId: user.id,
      userEmail: user.email ?? user.phone ?? user.id,
      action: 'DELETE',
      entity: 'Tariff',
      entityId: id,
      description: `حذف تعرفه: ${tariff.originCity.name}→${tariff.destCity.name}`,
      carrierId,
    })
  })

  return NextResponse.json({ success: true })
}
