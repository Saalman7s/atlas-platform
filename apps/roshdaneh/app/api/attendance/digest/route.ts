import { db } from '@/lib/db'
import { db as bonyadDb } from '@/bonyad/lib/db'
import { NextResponse } from 'next/server'
import { getAttendanceJobAccess } from '@/lib/cron-auth'

export async function POST(request: Request) {
  const access = await getAttendanceJobAccess(request, true)
  if (access instanceof NextResponse) return access

  const since = new Date(Date.now() - 7 * 86400000)
  const parents = await db.user.findMany({
    where: { isActive: true, accountStatus: 'active', children: { some: { isActive: true } } },
    select: { id: true, children: { where: { isActive: true }, select: { id: true } } },
  })
  const childIds = parents.flatMap(({ children }) => children.map(({ id }) => id))
  if (!childIds.length) return NextResponse.json({ ok: true, parents: 0, sent: 0 })

  const identityMaps = await db.userIdentityMap.findMany({
    where: { roshdanehUserId: { in: childIds } }, select: { roshdanehUserId: true, bonyadUserId: true },
  })
  const memberships = await bonyadDb.growthClubMember.findMany({
    where: {
      userId: { in: identityMaps.map(({ bonyadUserId }) => bonyadUserId) }, status: 'ACTIVE',
      user: { isActive: true }, club: { organization: { active: true } },
      attendanceRecords: { some: { session: { archivedAt: null, sessionDate: { gte: since } } } },
    },
    select: { userId: true },
  })
  const withAttendance = new Set(memberships.map(({ userId }) => userId))
  const childrenWithAttendance = new Set(identityMaps.filter(({ bonyadUserId }) => withAttendance.has(bonyadUserId)).map(({ roshdanehUserId }) => roshdanehUserId))

  let sent = 0
  const { queuePushToUsers } = await import('@/lib/push')
  for (const parent of parents) {
    const [child, ...others] = parent.children.filter(({ id }) => childrenWithAttendance.has(id)).map(({ id }) => id)
    if (!child) continue
    try {
      await queuePushToUsers([parent.id], {
        title: 'گزارش هفتگی حضور',
        body: 'گزارش هفتگی حضور در حساب کاربری شما آماده است.',
        url: '/dashboard/roshdaneh/attendance/children',
        authorization: { kind: 'guardian-attendance', childIds: [child, ...others] },
      })
      sent++
    } catch (error) {
      console.error('[attendance-digest] queue failed', error instanceof Error ? error.name : 'unknown')
    }
  }
  return NextResponse.json({ ok: true, parents: parents.length, sent })
}
