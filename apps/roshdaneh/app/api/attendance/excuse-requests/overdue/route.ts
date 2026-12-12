import { getClubScope } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'
import { NextResponse } from 'next/server'
import { isOrgAdmin } from '@/bonyad/lib/permissions'

export async function GET() {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })

  const days = 3
  const cutoff = new Date(Date.now() - days * 86400000)

  const clubs = await db.growthClub.findMany({
    where: {
      organizationId: scope.organizationId,
      ...(isOrgAdmin(scope.role) ? {} : { members: { some: { userId: scope.userId, status: 'ACTIVE', role: { in: ['OWNER', 'MANAGER'] } } } }),
    },
    select: { id: true },
  })
  const clubIds = clubs.map((c) => c.id)

  const requests = await db.attendanceExcuseRequest.findMany({
    where: { organizationId: scope.organizationId, clubId: { in: clubIds }, status: 'PENDING', createdAt: { lt: cutoff } },
    orderBy: { createdAt: 'asc' },
    include: { membership: { select: { user: { select: { name: true } } } }, session: { select: { title: true, sessionDate: true } } },
  })

  return NextResponse.json({ days, requests })
}
