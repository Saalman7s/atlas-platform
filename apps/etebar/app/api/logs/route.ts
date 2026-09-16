import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAuth } from '@/lib/current-user'
import { buildTextFieldsOr, mergeSearchOr } from '@/lib/search/prisma-search'

export async function GET(req: NextRequest) {
  const user = await requireAuth()
  if (user.role !== 'SUPER_ADMIN') return NextResponse.json({ error: 'شما دسترسی لازم برای این عملیات را ندارید' }, { status: 403 })

  const { searchParams } = new URL(req.url)
  const page = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '20')
  const query = searchParams.get('query') || ''
  const entity = searchParams.get('entity') || ''

  const searchFilter = mergeSearchOr(buildTextFieldsOr(query, ['userEmail', 'description', 'action']))

  const where = {
    AND: [
      ...(searchFilter ? [searchFilter] : []),
      ...(entity ? [{ entity }] : []),
    ],
  }

  const [data, total] = await Promise.all([
    db.activityLog.findMany({ where, skip: (page - 1) * limit, take: limit, orderBy: { createdAt: 'desc' } }),
    db.activityLog.count({ where }),
  ])

  return NextResponse.json({ data, pagination: { total, page, limit } })
}
