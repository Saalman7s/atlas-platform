import { db } from '@/bonyad/lib/db'
import { getClubScope } from '@/bonyad/lib/clubs/access'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const cronSecret = process.env.CRON_SECRET
  const provided = request.headers.get('x-cron-secret') || request.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
  const isCron = !!cronSecret && provided === cronSecret
  if (!isCron) {
    const scope = await getClubScope()
    if (!scope || (scope.role !== 'ADMIN' && scope.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: 'دسترسی مجاز نیست.' }, { status: 403 })
    }
  }
  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)
  const tomorrow = new Date(today.getTime() + 86400000)

  const orgs = await db.organization.findMany({ select: { id: true } })
  let remindedClubs = 0
  for (const org of orgs) {
    const clubs = await db.growthClub.findMany({ where: { organizationId: org.id }, select: { id: true, name: true } })
    for (const club of clubs) {
      const hasSession = await db.growthClubAttendanceSession.findFirst({ where: { clubId: club.id, sessionDate: { gte: today, lt: tomorrow } }, select: { id: true } })
      if (hasSession) continue
      const managers = await db.growthClubMember.findMany({ where: { clubId: club.id, status: 'ACTIVE', role: { in: ['OWNER', 'MANAGER'] } }, select: { userId: true } })
      const roshdanehIds: string[] = []
      for (const m of managers) {
        try {
          const u = await db.user.findUnique({ where: { id: m.userId }, select: { email: true, phone: true } })
          if (!u) continue
          const { findRoshdanehUser } = await import('@/lib/attendance-bot')
          const ru = await findRoshdanehUser(m.userId, u)
          if (ru) roshdanehIds.push(ru.id)
        } catch {}
      }
      if (!roshdanehIds.length) continue
      try {
        const { queuePushToUsers } = await import('@/lib/push')
        await queuePushToUsers(roshdanehIds, { title: 'یادآوری حضور و غیاب', body: `باشگاه «${club.name}» امروز ثبت حضور نداشته است.`, url: '/dashboard/roshdaneh/attendance' })
        remindedClubs++
      } catch {}
    }
  }
  return NextResponse.json({ ok: true, remindedClubs })
}
