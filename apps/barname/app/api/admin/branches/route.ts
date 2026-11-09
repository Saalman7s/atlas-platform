// Source: apps/etebar/app/api/users/route.ts (pattern), adapted for barname Branch model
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
  const query = searchParams.get('query') || ''
  const cityId = searchParams.get('cityId') || ''

  const where = scoped(carrierId, {
    ...(query ? { OR: [{ name: { contains: query } }, { numberPrefix: { contains: query } }] } : {}),
    ...(cityId ? { cityId } : {}),
  })

  const [data, total] = await Promise.all([
    db.branch.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { name: 'asc' },
      select: { id: true, name: true, numberPrefix: true, carrierId: true, cityId: true, createdAt: true, city: { select: { id: true, name: true } } },
    }),
    db.branch.count({ where }),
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
  const name = (body.name ?? '').trim()
  const cityId = (body.cityId ?? '').trim()
  const numberPrefix = (body.numberPrefix ?? '').trim()

  if (!name) return NextResponse.json({ error: 'نام شعبه الزامی است', field: 'name' }, { status: 400 })
  if (!cityId) return NextResponse.json({ error: 'شهر الزامی است', field: 'cityId' }, { status: 400 })
  if (!numberPrefix) return NextResponse.json({ error: 'پیشوند شماره الزامی است', field: 'numberPrefix' }, { status: 400 })

  // numberPrefix is globally unique (schema line 88)
  const dupPrefix = await db.branch.findFirst({ where: { numberPrefix } })
  if (dupPrefix) return NextResponse.json({ error: 'این پیشوند شماره قبلاً استفاده شده است', field: 'numberPrefix' }, { status: 409 })

  // verify city belongs to same carrier
  const city = await db.city.findFirst({ where: scoped(carrierId, { id: cityId }) })
  if (!city) return NextResponse.json({ error: 'شهر معتبر نیست', field: 'cityId' }, { status: 400 })

  const branch = await db.$transaction(async (tx) => {
    const created = await tx.branch.create({
      data: { carrierId, cityId, name, numberPrefix },
      select: { id: true, name: true, numberPrefix: true, carrierId: true, cityId: true, createdAt: true, city: { select: { id: true, name: true } } },
    })
    await logActivity(tx, {
      userId: user.id,
      userEmail: user.email ?? user.phone ?? user.id,
      action: 'CREATE',
      entity: 'Branch',
      entityId: created.id,
      description: `افزودن شعبه: ${name} (پیشوند: ${numberPrefix})`,
      carrierId,
    })
    return created
  })

  return NextResponse.json(branch, { status: 201 })
}
