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
  const nameOf = (u: { displayName: string | null; username: string }) => u.displayName || u.username

  const parents = await db.user.findMany({ where: { children: { some: {} } }, select: { id: true, displayName: true, username: true } })
  if (!parents.length) return NextResponse.json({ ok: true, parents: 0, sent: 0 })

  const parentIds = parents.map((p) => p.id)
  const children = await db.user.findMany({ where: { parentId: { in: parentIds } }, select: { id: true, parentId: true, displayName: true, username: true } })
  const childIds = children.map((c) => c.id)

  const identityMaps = childIds.length ? await db.userIdentityMap.findMany({ where: { roshdanehUserId: { in: childIds } }, select: { roshdanehUserId: true, bonyadUserId: true } }) : []
  const identityByChild = new Map(identityMaps.map((m) => [m.roshdanehUserId, m.bonyadUserId]))
  const bonyadUserIds = [...new Set(identityMaps.map((m) => m.bonyadUserId))]

  const memberships = bonyadUserIds.length ? await bonyadDb.growthClubMember.findMany({ where: { userId: { in: bonyadUserIds }, status: 'ACTIVE' }, select: { id: true, userId: true } }) : []
  const membershipIds = memberships.map((m) => m.id)
  const sessions = membershipIds.length ? await bonyadDb.growthClubAttendanceSession.findMany({ where: { records: { some: { membershipId: { in: membershipIds } } }, sessionDate: { gte: since } }, select: { records: { where: { membershipId: { in: membershipIds } }, select: { membershipId: true, status: true } } } }) : []

  // Aggregate counts per membership
  const countsByMembership = new Map<string, { present: number; absent: number; late: number; total: number }>()
  for (const m of memberships) countsByMembership.set(m.id, { present: 0, absent: 0, late: 0, total: 0 })
  for (const s of sessions) {
    for (const r of s.records) {
      const agg = countsByMembership.get(r.membershipId)
      if (!agg) continue
      agg.total += 1
      if (r.status === 'PRESENT') agg.present += 1
      else if (r.status === 'ABSENT') agg.absent += 1
      else if (r.status === 'LATE') agg.late += 1
    }
  }

  // Map bonyadUserId -> membership ids
  const membershipsByBonyadUser = new Map<string, string[]>()
  for (const m of memberships) {
    const list = membershipsByBonyadUser.get(m.userId) ?? []
    list.push(m.id)
    membershipsByBonyadUser.set(m.userId, list)
  }

  const childrenByParent = new Map<string, typeof children>()
  for (const c of children) {
    const list = childrenByParent.get(c.parentId!) ?? []
    list.push(c)
    childrenByParent.set(c.parentId!, list)
  }

  let sent = 0
  for (const parent of parents) {
    const kids = childrenByParent.get(parent.id) ?? []
    if (!kids.length) continue

    const lines: string[] = []
    for (const child of kids) {
      const bonyadUserId = identityByChild.get(child.id)
      if (!bonyadUserId) { lines.push(`${nameOf(child)}: اطلاعات حضور در دسترس نیست.`); continue }
      const mids = membershipsByBonyadUser.get(bonyadUserId) ?? []
      if (!mids.length) { lines.push(`${nameOf(child)}: عضو باشگاهی نیست.`); continue }

      let present = 0, absent = 0, late = 0, total = 0
      for (const mid of mids) {
        const c = countsByMembership.get(mid)
        if (!c) continue
        present += c.present; absent += c.absent; late += c.late; total += c.total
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
