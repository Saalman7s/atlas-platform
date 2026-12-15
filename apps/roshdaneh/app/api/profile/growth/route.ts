import { growthSummary } from '@/lib/activities/summary'
import { NextResponse } from 'next/server'
import { canViewOwnProfile, getViewer } from '@/lib/club-access'
import { readingCalendar } from '@/lib/reading-calendar'
import { db } from '@/lib/db'
import { getClubScope } from '@/bonyad/lib/clubs/access'
import { db as foundation } from '@/bonyad/lib/db'

const headers = { 'Cache-Control': 'private, no-store' }
const DAY = 86_400_000
const DAYS = 84

export async function GET() {
  const viewer = await getViewer()
  if (!viewer) return NextResponse.json({ error: 'برای دیدن مسیر رشد وارد شوید.' }, { status: 401, headers })
  const id = viewer.id
  if (!canViewOwnProfile(viewer, id)) return NextResponse.json({ error: 'دسترسی ندارید.' }, { status: 403, headers })
  const { today } = readingCalendar()
  const since = new Date(today.getTime() - (DAYS - 1) * DAY)
  const [reading, goal, shelf, scope, summary] = await Promise.all([
    db.readingDay.findMany({ where: { userId: id, day: { gte: since, lte: today } }, select: { day: true } }),
    db.readingGoal.findUnique({ where: { userId: id }, select: { daysPerMonth: true } }),
    db.shelfEntry.findMany({
      where: { userId: id, status: { in: ['reading', 'read'] } },
      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }], take: 8,
      select: { id: true, pagesRead: true, status: true, book: { select: { title: true, pages: true } } },
    }),
    getClubScope(), growthSummary(id),
  ])

  const [completed, memberships] = scope?.userId === id ? await Promise.all([
    foundation.growthStepProgress.findMany({
      where: {
        status: 'COMPLETED', completedAt: { not: null },
        enrollment: { userId: id, organizationId: scope.organizationId, track: { organizationId: scope.organizationId } },
        step: { track: { organizationId: scope.organizationId } },
      },
      orderBy: [{ completedAt: 'desc' }, { id: 'desc' }], take: 12,
      select: { id: true, completedAt: true, step: { select: { title: true, track: { select: { title: true } } } } },
    }),
    foundation.growthClubMember.findMany({
      where: { userId: id, status: 'ACTIVE', club: { organizationId: scope.organizationId } },
      orderBy: [{ joinedAt: 'desc' }, { id: 'desc' }], take: 12,
      select: {
        id: true, role: true, club: { select: { name: true, slug: true } },
        subdivisionMemberships: { orderBy: [{ subdivision: { name: 'asc' } }, { subdivisionId: 'asc' }], select: { subdivision: { select: { id: true, name: true } } } },
      },
    }),
  ]) : [[], []]

  const recordedDays = new Set(reading.map(({ day }) => day.toISOString().slice(0, 10)))
  const days = Array.from({ length: DAYS }, (_, i) => {
    const date = new Date(since.getTime() + i * DAY).toISOString().slice(0, 10)
    return { date, read: recordedDays.has(date) }
  })
  return NextResponse.json({ summary, days, monthlyGoal: goal?.daysPerMonth ?? null, shelf, completed, memberships }, { headers })
}
