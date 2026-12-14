import { db, type Prisma } from '@/bonyad/lib/db'
import { canReadAsGuardian, guardianAccess, type GuardianAccess } from '@/lib/governance/guardian'

const DAY = 86_400_000
const recent = (days: number, today: Date) => new Date(today.getTime() - days * DAY)
const dateKey = (date: Date) => date.toISOString().slice(0, 10)
const monthKey = (date: Date) => dateKey(date).slice(0, 7)
const civilDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit' })
export const attendanceToday = () => new Date(civilDay.format(new Date()) + 'T00:00:00.000Z')
const legacyLabels: Record<string, string> = { PRESENT: 'حاضر', ABSENT: 'غایب', LATE: 'با تأخیر', EXCUSED: 'موجه' }

type Event = {
  id: string; status: string; statusLabel: string; lateMinutes: number | null
  sessionTitle: string; sessionDate: Date; clubName: string
}

function legacyRecordWhere(organizationId: string, memberships: { id: string; clubId: string }[], date: Prisma.DateTimeFilter): Prisma.GrowthClubAttendanceRecordWhereInput {
  return {
    session: { organizationId, archivedAt: null, sessionDate: date },
    OR: memberships.map(({ id, clubId }) => ({ membershipId: id, session: { clubId } })),
  }
}

function listRecordWhere(organizationId: string, childId: string, date: Prisma.DateTimeFilter): Prisma.AttendanceListRecordWhereInput {
  return { userId: childId, session: { list: { organizationId, archivedAt: null }, archivedAt: null, sessionDate: date } }
}

async function individualRecords(organizationId: string, childId: string, date: Prisma.DateTimeFilter, take?: number): Promise<Event[]> {
  const memberships = await db.growthClubMember.findMany({
    where: { userId: childId, club: { organizationId } }, select: { id: true, clubId: true },
  })
  const [legacy, lists] = await Promise.all([
    db.growthClubAttendanceRecord.findMany({
      where: legacyRecordWhere(organizationId, memberships, date), take,
      orderBy: [{ session: { sessionDate: 'desc' } }, { id: 'desc' }],
      select: { id: true, status: true, lateMinutes: true, session: { select: { title: true, sessionDate: true, club: { select: { name: true } } } } },
    }),
    db.attendanceListRecord.findMany({
      where: { ...listRecordWhere(organizationId, childId, date), statusCode: { not: null } }, take,
      orderBy: [{ session: { sessionDate: 'desc' } }, { sessionId: 'desc' }],
      select: { sessionId: true, statusCode: true, statusLabel: true, session: { select: { title: true, sessionDate: true, list: { select: { title: true } } } } },
    }),
  ])
  return [
    ...legacy.map(({ id, session, status, lateMinutes }) => ({ id: 'club-' + id, status, statusLabel: legacyLabels[status] ?? status,
      lateMinutes, sessionTitle: session.title, sessionDate: session.sessionDate, clubName: session.club.name })),
    ...lists.map(({ sessionId, statusCode, statusLabel, session }) => ({ id: 'list-' + sessionId, status: statusCode!,
      statusLabel: statusLabel ?? statusCode!, lateMinutes: null, sessionTitle: session.title, sessionDate: session.sessionDate, clubName: session.list.title })),
  ].sort((a, b) => b.sessionDate.getTime() - a.sessionDate.getTime() || a.id.localeCompare(b.id))
}

function counts(events: Event[]) {
  const result = new Map<string, { label: string; count: number }>()
  for (const { statusLabel } of events) {
    const current = result.get(statusLabel)
    if (current) current.count++
    else result.set(statusLabel, { label: statusLabel, count: 1 })
  }
  return [...result.values()]
}

async function individualSchedule(organizationId: string, childId: string, today: Date) {
  const upcoming = { gte: today, lte: new Date(today.getTime() + 30 * DAY) }
  const club = { organizationId, members: { some: { userId: childId, status: 'ACTIVE' as const } } }
  const [clubs, clubSessions, lists] = await Promise.all([
    db.growthClub.findMany({ where: { ...club, meetingDay: { not: null } }, take: 30, orderBy: [{ name: 'asc' }, { id: 'asc' }],
      select: { id: true, name: true, meetingDay: true } }),
    db.growthClubAttendanceSession.findMany({ where: { organizationId, club, archivedAt: null, sessionDate: upcoming }, take: 30,
      orderBy: [{ sessionDate: 'asc' }, { id: 'asc' }], select: { id: true, title: true, sessionDate: true, startTime: true, club: { select: { name: true } } } }),
    db.attendanceListRecord.findMany({ where: listRecordWhere(organizationId, childId, upcoming), take: 30,
      orderBy: [{ session: { sessionDate: 'asc' } }, { sessionId: 'asc' }],
      select: { sessionId: true, session: { select: { title: true, sessionDate: true, list: { select: { title: true } } } } } }),
  ])
  const sessions = [
    ...clubSessions.map(({ id, club: { name }, ...session }) => ({ id: 'club-' + id, name, ...session })),
    ...lists.map(({ sessionId, session }) => ({ id: 'list-' + sessionId, name: session.list.title, title: session.title, sessionDate: session.sessionDate, startTime: null })),
  ].sort((a, b) => a.sessionDate.getTime() - b.sessionDate.getTime() || a.id.localeCompare(b.id)).slice(0, 30)
  return { clubs, sessions }
}

async function individualDashboard(link: GuardianAccess, today: Date) {
  const { id, organizationId, childId, child, organization } = link
  const allowed = (capability: Parameters<typeof canReadAsGuardian>[1]) => canReadAsGuardian(link, capability)
  const summarySince = recent(29, today)
  const reportSince = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 2, 1))
  const summary = allowed('SUMMARY')
  const reports = allowed('REPORTS')
  const [sessions, aggregates, schedule, announcements] = await Promise.all([
    allowed('ATTENDANCE') ? individualRecords(organizationId, childId, { lte: today }, 50) : undefined,
    summary || reports ? individualRecords(organizationId, childId, { gte: reports ? reportSince : summarySince, lte: today }) : [],
    allowed('SCHEDULE') ? individualSchedule(organizationId, childId, today) : undefined,
    allowed('ANNOUNCEMENTS') ? db.guardianAnnouncement.findMany({ where: { organizationId, childId }, take: 20,
      orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }], select: { id: true, title: true, body: true, publishedAt: true } }) : undefined,
  ])
  const byMonth = new Map<string, Event[]>()
  if (reports) for (const event of aggregates) {
    const period = monthKey(event.sessionDate)
    const group = byMonth.get(period)
    if (group) group.push(event)
    else byMonth.set(period, [event])
  }
  return {
    linkId: id, child: { id: childId, name: child.name }, organizationName: organization.name,
    sessions: sessions?.slice(0, 50),
    summary: summary ? { since: dateKey(summarySince), counts: counts(aggregates.filter((event) => event.sessionDate >= summarySince)) } : undefined,
    schedule,
    reports: reports ? [...byMonth].map(([month, events]) => ({ month, counts: counts(events) })) : undefined,
    announcements,
  }
}

export async function guardianDashboard(guardianId: string, childId?: string) {
  const filter = { guardianIds: [guardianId], childIds: childId ? [childId] : undefined }
  const { links } = await guardianAccess(filter)
  if (!links.length) return []
  const today = attendanceToday()
  const children: Awaited<ReturnType<typeof individualDashboard>>[] = []
  for (let offset = 0; offset < links.length; offset += 4) {
    children.push(...await Promise.all(links.slice(offset, offset + 4).map((link) => individualDashboard(link, today))))
  }
  // Check again before returning content in case a link changed during the reads.
  const current = new Map((await guardianAccess({ ...filter, linkIds: links.map(({ id }) => id) })).links.map((link) => [link.id, link]))
  const safe = new Set(links.filter((before) => {
    const after = current.get(before.id)
    return after && before.permissions.every((capability) => capability === 'NOTIFICATIONS' || canReadAsGuardian(after, capability))
  }).map(({ id }) => id))
  return children.filter(({ linkId }) => safe.has(linkId))
}

export async function recentlyRecordedChildren(organizationId: string, childIds: string[], since: Date, until: Date) {
  const date = { gte: since, lte: until }
  const [memberships, lists] = await Promise.all([
    db.growthClubMember.findMany({ where: { userId: { in: childIds }, club: { organizationId } }, select: { id: true, clubId: true, userId: true } }),
    db.attendanceListRecord.findMany({
      where: { userId: { in: childIds }, statusCode: { not: null },
        session: { list: { organizationId, archivedAt: null }, archivedAt: null, sessionDate: date } },
      distinct: ['userId'], select: { userId: true },
    }),
  ])
  const legacy = memberships.length ? await db.growthClubAttendanceRecord.findMany({
    where: legacyRecordWhere(organizationId, memberships, date), distinct: ['membershipId'], select: { membershipId: true },
  }) : []
  const membershipUsers = new Map(memberships.map(({ id, userId }) => [id, userId]))
  return new Set([...lists.map(({ userId }) => userId), ...legacy.map(({ membershipId }) => membershipUsers.get(membershipId))])
}
