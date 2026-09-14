import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { authorizeRosterImport } from '@/lib/personnel/roster-import/request'

/** GET /api/personnel/roster-import — تاریخچهٔ `RosterImport`های سازمان فعال (بدون ستون `report`) */
export async function GET(req: NextRequest) {
  const actor = await authorizeRosterImport()
  if (actor instanceof NextResponse) return actor

  const page = Math.max(1, parseInt(req.nextUrl.searchParams.get('page') ?? '1', 10) || 1)
  const limit = Math.min(100, Math.max(1, parseInt(req.nextUrl.searchParams.get('limit') ?? '20', 10) || 20))
  const where = { organizationId: actor.organizationId }

  const [items, total] = await Promise.all([
    db.rosterImport.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      omit: { report: true },
    }),
    db.rosterImport.count({ where }),
  ])

  // importedById عمداً relation نیست (§۶.۱ — نگهداری دائمی ممیزی)؛ نام کاربر جدا خوانده می‌شود
  const users = await db.user.findMany({
    where: { id: { in: [...new Set(items.map((i) => i.importedById))] } },
    select: { id: true, name: true },
  })
  const nameById = new Map(users.map((u) => [u.id, u.name]))

  return NextResponse.json({
    success: true,
    data: {
      items: items.map((i) => ({ ...i, importedByName: nameById.get(i.importedById) ?? null })),
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    },
  })
}
