// Source: apps/etebar/app/api/users/route.ts, adapted for barname User model
import { NextRequest, NextResponse } from 'next/server'
import { currentUser } from '@atlas/auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { getCarrierId, scoped } from '@/lib/server/tenant'
import { logActivity } from '@/lib/server/activity-log'
import type { Role } from '@prisma/barname-client'

const BRANCH_REQUIRED_ROLES: Role[] = ['CITY_AGENT', 'ISSUER']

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
  const filterRole = searchParams.get('role') || ''

  const where = scoped(carrierId, {
    ...(query ? { OR: [{ name: { contains: query } }, { phone: { contains: query } }] } : {}),
    ...(filterRole ? { role: filterRole as Role } : {}),
  })

  const [data, total] = await Promise.all([
    db.user.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: { id: true, name: true, phone: true, role: true, isLocked: true, branchId: true, carrierId: true, createdAt: true, branch: { select: { id: true, name: true } } },
    }),
    db.user.count({ where }),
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
  const phone = (body.phone ?? '').trim()
  const password = (body.password ?? '').trim()
  const newRole = (body.role ?? 'ISSUER') as Role
  const branchId = body.branchId ? (body.branchId as string).trim() || null : null

  if (!name) return NextResponse.json({ error: 'نام الزامی است', field: 'name' }, { status: 400 })
  if (!phone) return NextResponse.json({ error: 'شماره موبایل الزامی است', field: 'phone' }, { status: 400 })
  if (!password) return NextResponse.json({ error: 'رمز عبور الزامی است', field: 'password' }, { status: 400 })
  if (password.length < 6) return NextResponse.json({ error: 'رمز عبور باید حداقل ۶ کاراکتر باشد', field: 'password' }, { status: 400 })

  if (BRANCH_REQUIRED_ROLES.includes(newRole) && !branchId) {
    return NextResponse.json({ error: 'برای این نقش انتخاب شعبه الزامی است', field: 'branchId' }, { status: 400 })
  }

  const dup = await db.user.findFirst({ where: { phone } })
  if (dup) return NextResponse.json({ error: 'کاربری با این شماره از قبل ثبت شده است', field: 'phone' }, { status: 409 })

  if (branchId) {
    const branch = await db.branch.findFirst({ where: scoped(carrierId, { id: branchId }) })
    if (!branch) return NextResponse.json({ error: 'شعبه معتبر نیست', field: 'branchId' }, { status: 400 })
  }

  const bcrypt = await import('bcryptjs')
  const hashedPassword = await bcrypt.hash(password, 10)

  const created = await db.$transaction(async (tx) => {
    const newUser = await tx.user.create({
      data: { carrierId, name, phone, password: hashedPassword, role: newRole, branchId: branchId ?? null },
      select: { id: true, name: true, phone: true, role: true, isLocked: true, branchId: true, carrierId: true, createdAt: true },
    })
    await logActivity(tx, {
      userId: user.id,
      userEmail: user.email ?? user.phone ?? user.id,
      action: 'CREATE',
      entity: 'User',
      entityId: newUser.id,
      description: `افزودن کاربر: ${name} (${newRole})`,
      carrierId,
    })
    return newUser
  })

  return NextResponse.json(created, { status: 201 })
}
