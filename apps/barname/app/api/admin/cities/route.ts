// Source: apps/etebar/app/api/users/route.ts (pattern), adapted for barname City model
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

  const where = scoped(carrierId, query ? { name: { contains: query } } : undefined)

  const [data, total] = await Promise.all([
    db.city.findMany({ where, skip: (page - 1) * limit, take: limit, orderBy: { name: 'asc' }, select: { id: true, name: true, carrierId: true, createdAt: true, _count: { select: { branches: true } } } }),
    db.city.count({ where }),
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
  if (!name) return NextResponse.json({ error: 'نام شهر الزامی است' }, { status: 400 })

  const existing = await db.city.findFirst({ where: scoped(carrierId, { name }) })
  if (existing) return NextResponse.json({ error: 'شهری با این نام از قبل ثبت شده است', field: 'name' }, { status: 409 })

  const city = await db.$transaction(async (tx) => {
    const created = await tx.city.create({
      data: { carrierId, name },
      select: { id: true, name: true, carrierId: true, createdAt: true },
    })
    await logActivity(tx, {
      userId: user.id,
      userEmail: user.email ?? user.phone ?? user.id,
      action: 'CREATE',
      entity: 'City',
      entityId: created.id,
      description: `افزودن شهر: ${name}`,
      carrierId,
    })
    return created
  })

  return NextResponse.json(city, { status: 201 })
}
