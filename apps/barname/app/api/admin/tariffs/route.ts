// Source: apps/etebar/app/api/users/route.ts (pattern), adapted for barname Tariff model
import { NextRequest, NextResponse } from 'next/server'
import { currentUser } from '@atlas/auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { getCarrierId, scoped } from '@/lib/server/tenant'
import { logActivity } from '@/lib/server/activity-log'
import type { Role } from '@prisma/barname-client'

export async function GET(req: NextRequest) {
  const user = await currentUser(authOptions)
  const role = user?.role as Role | undefined
  if (!user || role !== 'SYSTEM_ADMIN') {
    return NextResponse.json({ error: 'دسترسی ندارید' }, { status: 403 })
  }
  const carrierId = getCarrierId({ carrierId: user.organizationId })

  const { searchParams } = new URL(req.url)
  const page = Math.max(1, parseInt(searchParams.get('page') || '1'))
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20')))
  const originCityId = searchParams.get('originCityId') || ''
  const destCityId = searchParams.get('destCityId') || ''

  const where = scoped(carrierId, {
    ...(originCityId ? { originCityId } : {}),
    ...(destCityId ? { destCityId } : {}),
  })

  const [data, total] = await Promise.all([
    db.tariff.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: [{ originCity: { name: 'asc' } }, { destCity: { name: 'asc' } }],
      select: {
        id: true,
        perUnitAmount: true,
        carrierId: true,
        originCityId: true,
        destCityId: true,
        createdAt: true,
        originCity: { select: { id: true, name: true } },
        destCity: { select: { id: true, name: true } },
      },
    }),
    db.tariff.count({ where }),
  ])

  return NextResponse.json({ data, pagination: { total, page, limit } })
}

export async function POST(req: NextRequest) {
  const user = await currentUser(authOptions)
  const role = user?.role as Role | undefined
  if (!user || role !== 'SYSTEM_ADMIN') {
    return NextResponse.json({ error: 'دسترسی ندارید' }, { status: 403 })
  }
  const carrierId = getCarrierId({ carrierId: user.organizationId })

  const body = await req.json()
  const originCityId = (body.originCityId ?? '').trim()
  const destCityId = (body.destCityId ?? '').trim()
  const perUnitAmount = parseInt(body.perUnitAmount ?? '0')

  if (!originCityId) return NextResponse.json({ error: 'شهر مبدأ الزامی است', field: 'originCityId' }, { status: 400 })
  if (!destCityId) return NextResponse.json({ error: 'شهر مقصد الزامی است', field: 'destCityId' }, { status: 400 })
  if (isNaN(perUnitAmount) || perUnitAmount <= 0) return NextResponse.json({ error: 'مبلغ تعرفه باید عدد مثبت باشد', field: 'perUnitAmount' }, { status: 400 })

  const [origin, dest] = await Promise.all([
    db.city.findFirst({ where: scoped(carrierId, { id: originCityId }) }),
    db.city.findFirst({ where: scoped(carrierId, { id: destCityId }) }),
  ])
  if (!origin) return NextResponse.json({ error: 'شهر مبدأ معتبر نیست', field: 'originCityId' }, { status: 400 })
  if (!dest) return NextResponse.json({ error: 'شهر مقصد معتبر نیست', field: 'destCityId' }, { status: 400 })

  const dup = await db.tariff.findFirst({ where: scoped(carrierId, { originCityId, destCityId }) })
  if (dup) return NextResponse.json({ error: 'تعرفه‌ای برای این مسیر از قبل ثبت شده است' }, { status: 409 })

  const tariff = await db.$transaction(async (tx) => {
    const created = await tx.tariff.create({
      data: { carrierId, originCityId, destCityId, perUnitAmount },
      select: { id: true, perUnitAmount: true, carrierId: true, originCityId: true, destCityId: true, createdAt: true, originCity: { select: { id: true, name: true } }, destCity: { select: { id: true, name: true } } },
    })
    await logActivity(tx, {
      userId: user.id,
      userEmail: user.email ?? user.phone ?? user.id,
      action: 'CREATE',
      entity: 'Tariff',
      entityId: created.id,
      description: `افزودن تعرفه: ${origin.name} → ${dest.name} (${perUnitAmount} ریال)`,
      carrierId,
    })
    return created
  })

  return NextResponse.json(tariff, { status: 201 })
}
