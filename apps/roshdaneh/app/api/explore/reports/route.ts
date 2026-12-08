import { NextResponse } from 'next/server'
import { getClubScope } from '@/bonyad/lib/clubs/access'
import { decodeExploreCursor, encodeExploreCursor } from '@/bonyad/lib/explore/pagination'
import { db } from '@/bonyad/lib/db'

export async function GET(request: Request) {
  const scope = await getClubScope()
  if (!scope || !['ADMIN', 'SUPER_ADMIN'].includes(scope.role)) return NextResponse.json({ error: 'صف گزارش‌ها دسترسی مدیر سازمان می‌خواهد.' }, { status: 403 })
  const rawCursor = new URL(request.url).searchParams.get('cursor')
  const cursor = rawCursor ? decodeExploreCursor(rawCursor) : null
  if (rawCursor && !cursor) return NextResponse.json({ error: 'نشانگر صفحه‌بندی معتبر نیست؛ فهرست را تازه‌سازی کنید.' }, { status: 422 })

  const rows = await db.growthPostReport.findMany({
    where: {
      organizationId: scope.organizationId,
      status: 'OPEN',
      ...(cursor ? { AND: [{ OR: [{ createdAt: { gt: cursor.createdAt } }, { createdAt: cursor.createdAt, id: { gt: cursor.id } }] }] } : {}),
    },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    take: 51,
    select: {
      id: true, reason: true, details: true, createdAt: true,
      reporter: { select: { id: true, name: true } },
      post: { select: { id: true, content: true, status: true, createdAt: true, author: { select: { id: true, name: true } }, club: { select: { id: true, name: true } } } },
    },
  })
  const reports = rows.slice(0, 50)
  const last = reports[reports.length - 1]
  return NextResponse.json({
    reports,
    nextCursor: rows.length > 50 && last ? encodeExploreCursor({ id: last.id, createdAt: last.createdAt }) : null,
  })
}
