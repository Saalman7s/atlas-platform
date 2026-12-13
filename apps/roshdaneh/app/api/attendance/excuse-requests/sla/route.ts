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

    const byOrg = new Map<string, number>()
    for (const r of overdue) byOrg.set(r.organizationId, (byOrg.get(r.organizationId) || 0) + 1)

    let notified = 0
    const { queuePushToUsers } = await import('@/lib/push')
    for (const [orgId, count] of byOrg) {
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
        await queuePushToUsers(adminIds, {
          title: 'درخواست‌های عذرخواهی معوق',
          body: `${count} درخواست عذرخواهی بیش از ${days} روز منتظر بررسی است.`,
          url: '/dashboard/roshdaneh/attendance',
          authorization: { kind: 'organization-attendance', organizationId: orgId },
        })
        notified += adminIds.length
      } catch {}
    }
    return NextResponse.json({ ok: true, overdue: overdue.length, notified })
  } catch (error) {
    console.error('[excuse-sla] failed', error instanceof Error ? error.message : error)
    return NextResponse.json({ error: 'unavailable' }, { status: 503 })
  }
}
