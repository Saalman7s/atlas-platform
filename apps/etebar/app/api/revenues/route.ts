// Source: apps/etebar/app/api/expenses/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession, toDecimalString } from '@/lib/api-helpers'
import { FINANCE_ADMIN_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!FINANCE_ADMIN_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)

  const sp = req.nextUrl.searchParams
  const page = parseInt(sp.get('page') ?? '1')
  const limit = parseInt(sp.get('limit') ?? '10')
  const search = sp.get('search') ?? ''
  const source = sp.get('source') ?? ''
  const sortBy = sp.get('sortBy') ?? 'recordedAt'
  const sortOrder = sp.get('sortOrder') ?? 'desc'
  const skip = (page - 1) * limit

  const where: any = {
    ...(organizationId ? { organizationId } : {}),
  }

  // جستجو در توضیحات
  if (search) {
    where.description = { contains: search, mode: 'insensitive' }
  }

  // فیلتر نوع درآمد
  if (source) {
    where.source = source
  }

  // مرتب‌سازی
  const orderBy: any = {}
  if (sortBy === 'recordedAt') {
    orderBy.recordedAt = sortOrder === 'asc' ? 'asc' : 'desc'
  } else if (sortBy === 'amount') {
    orderBy.amount = sortOrder === 'asc' ? 'asc' : 'desc'
  } else {
    orderBy.recordedAt = 'desc'
  }

  const [items, total] = await Promise.all([
    db.revenue.findMany({
      where,
      orderBy,
      skip,
      take: limit,
    }),
    db.revenue.count({ where }),
  ])

  const data = items.map(item => ({
    id: item.id,
    source: item.source,
    amount: toDecimalString(item.amount),
    description: item.description,
    recordedAt: item.recordedAt.toISOString(),
  }))

  return NextResponse.json({
    success: true,
    data: {
      items: data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  })
}
