import { db } from '@/lib/db'
import { db as bonyadDb } from '@/bonyad/lib/db'
import { NextResponse } from 'next/server'
import { getClubScope } from '@/bonyad/lib/clubs/access'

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

  const since = new Date(Date.now() - 7 * 86400000)
  const parents = await db.user.findMany({ where: { children: { some: {} } }, select: { id: true, displayName: true, username: true } })
  const nameOf = (u: { displayName: string | null; username: string }) => u.displayName || u.username

  let sent = 0
  for (const parent of parents) {
    const children = await db.user.findMany({ where: { parentId: parent.id }, select: { id: true, displayName: true, username: true } })
    if (!children.length) continue

    const lines: string[] = []
    for (const child of children) {
      let bonyadUserId: string | null = null
      try {
        const map = await db.userIdentityMap.findFirst({ where: { roshdanehUserId: child.id }, select: { bonyadUserId: true } })
        bonyadUserId = map?.bonyadUserId ?? null
      } catch { bonyadUserId = null }
      if (!bonyadUserId) { lines.push(`${nameOf(child)}: اطلاعات حضور در دسترس نیست.`); continue }

      const memberships = await bonyadDb.growthClubMember.findMany({ where: { userId: bonyadUserId, status: 'ACTIVE' }, select: { id: true, club: { select: { name: true } } } })
      if (!memberships.length) { lines.push(`${nameOf(child)}: عضو باشگاهی نیست.`); continue }

      let present = 0, absent = 0, late = 0, total = 0
      for (const m of memberships) {
        const sessions = await bonyadDb.growthClubAttendanceSession.findMany({ where: { records: { some: { membershipId: m.id } }, sessionDate: { gte: since } }, select: { records: { where: { membershipId: m.id }, select: { status: true } } } })
        for (const s of sessions) {
          const r = s.records[0]
          if (!r) continue
          total++
          if (r.status === 'PRESENT') present++
          else if (r.status === 'ABSENT') absent++
          else if (r.status === 'LATE') late++
        }
      }
      lines.push(`${nameOf(child)}: ${present} حاضر، ${absent} غایب، ${late} تأخیر (از ${total} جلسه)`)
    }

    const body = `گزارش هفتگی حضور فرزندان:\n${lines.join('\n')}`
    try {
      const { queuePushToUsers } = await import('@/lib/push')
      await queuePushToUsers([parent.id], { title: 'گزارش هفتگی حضور', body, url: '/dashboard/roshdaneh/attendance/children' })
      sent++
    } catch {}
  }

  return NextResponse.json({ ok: true, parents: parents.length, sent })
}
