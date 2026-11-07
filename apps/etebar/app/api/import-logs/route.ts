import { NextRequest, NextResponse } from 'next/server'
import { requireSession, getOrgFilter, jsonError } from '@/lib/api-helpers'
import { buildTextFieldsOr, mergeSearchOr } from '@/lib/search/prisma-search'
import { db } from '@/lib/db'
import { ImportType, ImportStatus } from '@prisma/etebar-client'
import { IMPORT_LOG_ROLES } from '@/lib/authz/roles'
import type { AtlasRole } from '@atlas/auth'

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!IMPORT_LOG_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)
  
  const organizationId = getOrgFilter(user)
  
  const search = req.nextUrl.searchParams.get('search') ?? ''
  const type = req.nextUrl.searchParams.get('type') ?? ''
  const status = req.nextUrl.searchParams.get('status') ?? ''
  const page = parseInt(req.nextUrl.searchParams.get('page') ?? '1')
  const limit = parseInt(req.nextUrl.searchParams.get('limit') ?? '20')

  const where = {
    ...(organizationId ? { organizationId } : {}),
    ...(type ? { type: type as ImportType } : {}),
    ...(status ? { status: status as ImportStatus } : {}),
    ...(mergeSearchOr(buildTextFieldsOr(search, ['fileName'])) ?? {}),
  }

  const [items, total] = await Promise.all([
    db.importLog.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { uploadedAt: 'desc' },
      include: {
        uploadedBy: {
          select: { name: true, email: true },
        },
        organization: {
          select: { name: true, code: true },
        },
      },
    }),
    db.importLog.count({ where }),
  ])

  return NextResponse.json({
    success: true,
    data: {
      items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    },
  })
}
