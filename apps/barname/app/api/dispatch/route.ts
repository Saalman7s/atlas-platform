// Source: apps/etebar/app/api/users/route.ts — dropped @/lib/api-helpers (does not exist here);
// errors are plain NextResponse.json({ error }, { status }); tenant scoping via lib/server/tenant.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { currentUser } from '@atlas/auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { getCarrierId, scoped } from '@/lib/server/tenant'
import { logActivity } from '@/lib/server/activity-log'
import { FEATURES } from '@/config/features'
import type { Role } from '@prisma/barname-client'
import { jalaliToIso, toGregorian } from '@atlas/persian-date'

/** flag off → 404, not 403: a disabled feature must not confirm it exists (بند ۲-۱) */
function featureGuard() {
  if (!FEATURES.dispatch) {
    return NextResponse.json({ error: 'یافت نشد' }, { status: 404 })
  }
  return null
}

function roleOf(user: { role: unknown }): Role {
  return user.role as unknown as Role
}

const createDispatchSchema = z.object({
  vehicle: z.string().min(1, 'مشخصات خودرو الزامی است'),
  driverName: z.string().min(1, 'نام راننده الزامی است'),
  tripDate: z.string().min(1, 'تاریخ اعزام الزامی است'),
})

function parseJalaliDate(dateStr: string): Date {
  const iso = jalaliToIso(dateStr.trim())
  const parts = iso.split('-').map(Number)
  if (parts.length < 3 || parts.some(isNaN)) {
    throw new Error('تاریخ نامعتبر است')
  }
  const [jYear, jMonth, jDay] = parts
  const { year, month, day } = toGregorian(jYear, jMonth, jDay)
  return new Date(Date.UTC(year, month - 1, day))
}

export async function GET(req: NextRequest) {
  const guard = featureGuard()
  if (guard) return guard

  const user = await currentUser(authOptions)
  if (!user) return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 401 })
  if (roleOf(user) !== 'SYSTEM_ADMIN') return NextResponse.json({ error: 'دسترسی محدود است' }, { status: 403 })

  const carrierId = getCarrierId({ carrierId: user.organizationId })

  const { searchParams } = new URL(req.url)
  const page = Math.max(1, parseInt(searchParams.get('page') || '1'))
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20')))

  const where = scoped(carrierId)
  const [items, total] = await Promise.all([
    db.dispatchTrip.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { tripDate: 'desc' },
      select: { id: true, vehicle: true, driverName: true, tripDate: true, createdAt: true },
    }),
    db.dispatchTrip.count({ where }),
  ])

  return NextResponse.json({
    data: {
      items,
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
    },
  })
}

export async function POST(req: NextRequest) {
  const guard = featureGuard()
  if (guard) return guard

  const user = await currentUser(authOptions)
  if (!user) return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 401 })
  if (roleOf(user) !== 'SYSTEM_ADMIN') return NextResponse.json({ error: 'دسترسی محدود است' }, { status: 403 })

  const carrierId = getCarrierId({ carrierId: user.organizationId })

  const body = await req.json().catch(() => null)
  if (!body) return NextResponse.json({ error: 'بدنه‌ی درخواست نامعتبر است' }, { status: 400 })

  const parsed = createDispatchSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 400 })
  }

  let tripDate: Date
  try {
    tripDate = parseJalaliDate(parsed.data.tripDate)
  } catch {
    return NextResponse.json({ error: 'تاریخ اعزام نامعتبر است' }, { status: 400 })
  }

  const userEmail = user.phone ?? user.email ?? ''

  const trip = await db.$transaction(async (tx) => {
    const created = await tx.dispatchTrip.create({
      data: scoped(carrierId, {
        vehicle: parsed.data.vehicle,
        driverName: parsed.data.driverName,
        tripDate,
      }),
      select: { id: true, vehicle: true, driverName: true, tripDate: true, createdAt: true },
    })
    await logActivity(tx, {
      userId: user.id,
      userEmail,
      action: 'CREATE',
      entity: 'DispatchTrip',
      entityId: created.id,
      description: `ثبت سفر اعزام: ${created.vehicle} — ${created.driverName}`,
      carrierId,
    })
    return created
  })

  return NextResponse.json(trip, { status: 201 })
}
