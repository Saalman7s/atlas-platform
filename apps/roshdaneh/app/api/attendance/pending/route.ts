import { NextResponse } from 'next/server'
import { getClubScope, canManageClub } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'

export async function GET() {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })

  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)
  const tomorrow = new Date(today)
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1)

  const clubs = await db.growthClub.findMany({
    where: {
      organizationId: scope.organizationId,
      ...(scope.role === 'ADMIN' || scope.role === 'SUPER_ADMIN' ? {} : {
        members: { some: { userId: scope.userId, status: 'ACTIVE', role: { in: ['OWNER', 'MANAGER'] } } },
      }),
    },
    select: { id: true, name: true },
  })

  const clubIds = clubs.map((c) => c.id)
  const sessionsToday = await db.growthClubAttendanceSession.findMany({
    where: { clubId: { in: clubIds }, sessionDate: { gte: today, lt: tomorrow } },
    select: { clubId: true },
  })
  const recorded = new Set(sessionsToday.map((s) => s.clubId))
  const pending = clubs.filter((c) => !recorded.has(c.id))

  return NextResponse.json({ pending, total: clubs.length })
}
