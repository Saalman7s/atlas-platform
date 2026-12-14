import { NextResponse } from 'next/server'
import { getAttendanceJobAccess } from '@/lib/cron-auth'
import { guardianDeliveryGroups } from '@/lib/attendance-parents'
import { guardianAccess, type GuardianAccess } from '@/lib/governance/guardian'
import { attendanceToday, recentlyRecordedChildren } from '@/lib/guardians/dashboard'

export async function POST(request: Request) {
  const access = await getAttendanceJobAccess(request, true)
  if (access instanceof NextResponse) return access

  const today = attendanceToday()
  const since = new Date(today.getTime() - 6 * 86400000)
  const parents = new Set<string>()
  const eligible: GuardianAccess[] = []
  let after: string | undefined
  do {
    const { links, lastId } = await guardianAccess({ notification: 'SUMMARY', after, take: 100 })
    const byOrganization = new Map<string, GuardianAccess[]>()
    for (const link of links) {
      parents.add(link.guardianId)
      const group = byOrganization.get(link.organizationId)
      if (group) group.push(link)
      else byOrganization.set(link.organizationId, [link])
    }
    for (const [organizationId, links] of byOrganization) {
      const recentlyRecorded = await recentlyRecordedChildren(organizationId, [...new Set(links.map(({ childId }) => childId))], since, today)
      eligible.push(...links.filter(({ childId }) => recentlyRecorded.has(childId)))
    }
    after = lastId
  } while (after)

  let sent = 0
  const { queuePushToUsers } = await import('@/lib/push')
  for (const [guardianId, linkIds] of guardianDeliveryGroups(eligible)) {
    try {
      await queuePushToUsers([guardianId], {
        title: 'گزارش هفتگی حضور',
        body: 'خلاصهٔ حضور در حساب کاربری شما آماده است.',
        url: '/dashboard/roshdaneh/attendance/children',
        authorization: { kind: 'guardian-attendance', linkIds, capability: 'SUMMARY' },
      })
      sent++
    } catch (error) {
      console.error('[attendance-digest] queue failed', error instanceof Error ? error.name : 'unknown')
    }
  }
  return NextResponse.json({ ok: true, parents: parents.size, sent })
}
