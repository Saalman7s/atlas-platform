import { db } from '@/bonyad/lib/db'
import { NextResponse } from 'next/server'
import { getAttendanceJobAccess } from '@/lib/cron-auth'

const BATCH_SIZE = 5

export async function POST(request: Request) {
  const access = await getAttendanceJobAccess(request)
  if (access instanceof NextResponse) return access

  const { searchParams } = new URL(request.url)
  const cursor = searchParams.get('cursor') ?? undefined
  const batchSize = Number(searchParams.get('batchSize') ?? BATCH_SIZE)
  if (!Number.isInteger(batchSize) || batchSize < 1 || batchSize > BATCH_SIZE) {
    return NextResponse.json({ error: 'اندازهٔ دسته معتبر نیست.' }, { status: 422 })
  }

  const orgs = await db.organization.findMany({
    where: { active: true, id: access.organizationId ?? (cursor ? { gt: cursor } : undefined) },
    orderBy: { id: 'asc' },
    take: batchSize,
    select: { id: true },
  })

  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)
  const tomorrow = new Date(today.getTime() + 86400000)

  let remindedClubs = 0
  for (const org of orgs) {
    const clubs = await db.growthClub.findMany({ where: { organizationId: org.id, status: { not: 'CLOSED' } }, select: { id: true, name: true } })
    for (const club of clubs) {
      const hasSession = await db.growthClubAttendanceSession.findFirst({ where: { clubId: club.id, sessionDate: { gte: today, lt: tomorrow }, archivedAt: null }, select: { id: true } })
      if (hasSession) continue
      const managers = await db.growthClubMember.findMany({
        where: {
          clubId: club.id, status: 'ACTIVE', role: { in: ['OWNER', 'MANAGER'] },
          user: { isActive: true, memberships: { some: { organizationId: org.id, active: true } } },
        },
        select: { userId: true, user: { select: { email: true, phone: true } } },
      })
      const roshdanehIds: string[] = []
      for (const m of managers) {
        try {
          const { findRoshdanehUser } = await import('@/lib/attendance-bot')
          const ru = await findRoshdanehUser(m.userId, m.user)
          if (ru) roshdanehIds.push(ru.id)
        } catch {}
      }
      if (!roshdanehIds.length) continue
      try {
        const { queuePushToUsers } = await import('@/lib/push')
        await queuePushToUsers(roshdanehIds, { title: 'یادآوری حضور و غیاب', body: `باشگاه «${club.name}» امروز ثبت حضور نداشته است.`, url: '/dashboard/roshdaneh/attendance', clubId: club.id, authorization: { kind: 'club-attendance', clubId: club.id } })
        remindedClubs++
      } catch {}
    }
  }

  const nextCursor = !access.organizationId && orgs.length === batchSize ? orgs[orgs.length - 1].id : null
  return NextResponse.json({ ok: true, remindedClubs, nextCursor, processed: orgs.length })
}
