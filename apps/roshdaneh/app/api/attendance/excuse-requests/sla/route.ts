import { db } from '@/bonyad/lib/db'
import { db as roshdanehDb } from '@/lib/db'
import { NextResponse } from 'next/server'
import { getAttendanceJobAccess } from '@/lib/cron-auth'

const DEFAULT_DAYS = 3

export async function POST(request: Request) {
  const access = await getAttendanceJobAccess(request)
  if (access instanceof NextResponse) return access

  const url = new URL(request.url)
  const days = Number(url.searchParams.get('days') ?? DEFAULT_DAYS)
  if (!Number.isInteger(days) || days < 1 || days > 365) return NextResponse.json({ error: 'بازهٔ یادآوری معتبر نیست.' }, { status: 422 })
  const cutoff = new Date(Date.now() - days * 86400000)

  try {
    const overdue = await db.attendanceExcuseRequest.findMany({
      where: { organizationId: access.organizationId ?? undefined, status: 'PENDING', createdAt: { lt: cutoff } },
      select: { id: true, organizationId: true, clubId: true },
    })
    if (!overdue.length) return NextResponse.json({ ok: true, overdue: 0, notified: 0 })

    const byOrg = new Set(overdue.map(({ organizationId }) => organizationId))

    let notified = 0
    const { publishGovernanceNotice } = await import('@/lib/governance/notifications')
    const day = new Date().toISOString().slice(0, 10)
    for (const orgId of byOrg) {
      const memberships = await db.organizationMembership.findMany({
        where: { organizationId: orgId, active: true, role: 'ADMIN', organization: { active: true }, user: { isActive: true } },
        select: { userId: true },
      })
      const admins = await roshdanehDb.user.findMany({
        where: { id: { in: memberships.map(({ userId }) => userId) }, isActive: true, accountStatus: 'active' },
        select: { id: true },
      })
      const adminIds = admins.map((a) => a.id)
      if (!adminIds.length) continue
      try {
        notified += await publishGovernanceNotice(adminIds, { kind: 'organization-attendance', organizationId: orgId }, `excuse:${orgId}:${day}`)
      } catch {}
    }
    return NextResponse.json({ ok: true, overdue: overdue.length, notified })
  } catch (error) {
    console.error('[excuse-sla] failed', error instanceof Error ? error.message : error)
    return NextResponse.json({ error: 'unavailable' }, { status: 503 })
  }
}
