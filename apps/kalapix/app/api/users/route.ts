// Source: apps/etebar/app/api/users/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAuth } from '@atlas/auth'
import { authOptions } from '@/lib/auth'
import { Role } from '@prisma/kalapix-client'

export async function GET(req: NextRequest) {
  const user = await requireAuth(authOptions)
  if (user.role !== 'ADMIN') return NextResponse.json({ error: 'شما دسترسی لازم برای این عملیات را ندارید' }, { status: 403 })

  const { searchParams } = new URL(req.url)
  const page = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '10')
  const query = searchParams.get('query') || ''
  const role = searchParams.get('role') || ''

  const searchFilter = query
    ? { OR: [{ name: { contains: query, mode: 'insensitive' as const } }, { email: { contains: query, mode: 'insensitive' as const } }] }
    : null

  const where = {
    AND: [
      ...(searchFilter ? [searchFilter] : []),
      ...(role ? [{ role: role as Role }] : []),
    ],
  }

  const [data, total] = await Promise.all([
    db.user.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: { id: true, name: true, email: true, phone: true, role: true, isActive: true, createdAt: true },
    }),
    db.user.count({ where }),
  ])

  return NextResponse.json({ data, pagination: { total, page, limit } })
}

export async function POST(req: NextRequest) {
  const user = await requireAuth(authOptions)
  if (user.role !== 'ADMIN') return NextResponse.json({ error: 'شما دسترسی لازم برای این عملیات را ندارید' }, { status: 403 })

  const body = await req.json()

  if (!body.password || body.password.length < 12) {
    return NextResponse.json({ error: 'رمز عبور باید حداقل ۱۲ کاراکتر باشد' }, { status: 400 })
  }

  const bcrypt = await import('bcryptjs')
  const hashed = await bcrypt.hash(body.password, 10)

  const newUser = await db.user.create({
    data: {
      name: body.name,
      email: body.email,
      phone: body.phone || null,
      password: hashed,
      role: body.role || 'OPERATOR',
    },
    select: { id: true, name: true, email: true, phone: true, role: true, isActive: true, createdAt: true },
  })
  return NextResponse.json(newUser, { status: 201 })
}
