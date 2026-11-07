import { NextRequest, NextResponse } from 'next/server'
import { toLatinDigits, normalizeIranMobile } from '@atlas/kyc/utils'
import { db } from '@/lib/db'
import { requireAuth } from '@/lib/current-user'
import { Role } from '@/lib/db'
import { buildTextFieldsOr, mergeSearchOr } from '@/lib/search/prisma-search'

export async function GET(req: NextRequest) {
  const user = await requireAuth()
  if (user.role !== 'SUPER_ADMIN') return NextResponse.json({ error: 'شما دسترسی لازم برای این عملیات را ندارید' }, { status: 403 })

  const { searchParams } = new URL(req.url)
  const page = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '10')
  const query = searchParams.get('query') || ''
  const role = searchParams.get('role') || ''

  const searchFilter = mergeSearchOr(buildTextFieldsOr(query, ['name', 'email']))

  const where = {
    AND: [
      ...(searchFilter ? [searchFilter] : []),
      ...(role ? [{ role: role as Role }] : []),
    ],
  }

  const [data, total] = await Promise.all([
    db.user.findMany({ where, skip: (page - 1) * limit, take: limit, orderBy: { createdAt: 'desc' }, select: { id: true, name: true, email: true, phone: true, role: true, isActive: true, createdAt: true } }),
    db.user.count({ where }),
  ])

  return NextResponse.json({ data, pagination: { total, page, limit } })
}

export async function POST(req: NextRequest) {
  const user = await requireAuth()
  if (user.role !== 'SUPER_ADMIN') return NextResponse.json({ error: 'شما دسترسی لازم برای این عملیات را ندارید' }, { status: 403 })

  const body = await req.json()
  const bcrypt = await import('bcryptjs')
  const hashed = await bcrypt.hash(body.password, 10)

  const normalizedPhone = body.phone ? (normalizeIranMobile(body.phone) ?? toLatinDigits(body.phone)) : null

  const newUser = await db.user.create({
    data: { name: body.name, email: body.email, phone: normalizedPhone, password: hashed, role: body.role || 'OPERATOR' },
    select: { id: true, name: true, email: true, phone: true, role: true, isActive: true, createdAt: true },
  })
  return NextResponse.json(newUser, { status: 201 })
}