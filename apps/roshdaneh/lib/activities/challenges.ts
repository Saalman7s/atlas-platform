import { db, type Prisma } from '@/lib/db'
import { hasLevelTwo } from '@/lib/governance/level-two'
import { verifyCurrentPassword } from '@/lib/governance/reauth'
import { readingCalendar } from '@/lib/reading-calendar'
import { ActivityError } from './service'

export function distinctDays(days: Date[], from: Date, through: Date) {
  return new Set(days.filter(d => d >= from && d <= through).map(d => d.getTime())).size
}

const active = { isActive: true, accountStatus: 'active' }
const source = (id: string) => 'reading-challenge:' + id
const member = (userId: string) => ({ userId, status: 'approved' as const })
const entrySelect = { userId: true, joinedAt: true, user: { select: { displayName: true, username: true } } }

export async function listChallenges(userId: string) {
  const manager = await hasLevelTwo(userId)
  const rows = await db.clubChallenge.findMany({
    where: { readingDays: true, target: { gt: 0 }, club: { OR: [
      { memberships: { some: member(userId) } }, ...(manager ? [{ managerId: userId }] : []),
    ] } },
    orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    select: {
      id: true, title: true, description: true, target: true, points: true,
      club: { select: { name: true, managerId: true, memberships: { where: member(userId), select: { userId: true } } } },
      entries: { where: { user: active, OR: [
        { userId }, ...(manager ? [{ challenge: { club: { managerId: userId } } }] : []),
      ] }, select: entrySelect },
      clubId: true,
    },
  })
  const users = [...new Set(rows.flatMap(row => row.entries.map(e => e.userId)))]
  const { today } = readingCalendar()
  const earliest = rows.flatMap(row => row.entries).reduce((min, e) => e.joinedAt < min ? e.joinedAt : min, new Date())
  const [members, days, awards] = users.length ? await Promise.all([
    db.clubMembership.findMany({ where: { userId: { in: users }, clubId: { in: rows.map(r => r.clubId) }, status: 'approved' }, select: { userId: true, clubId: true } }),
    db.readingDay.findMany({ where: { userId: { in: users }, day: { gte: readingCalendar(earliest).today, lte: today } }, select: { userId: true, day: true } }),
    db.growthAward.findMany({ where: { userId: { in: users }, source: { in: rows.map(r => source(r.id)) } }, select: { userId: true, source: true } }),
  ]) : [[], [], []]
  const byReader = new Map<string, Date[]>()
  for (const { userId: id, day } of days) {
    if (!byReader.has(id)) byReader.set(id, [])
    byReader.get(id)!.push(day)
  }
  return rows.map(({ club, clubId, entries, ...row }) => {
    const progress = entries.filter(e => members.some(m => m.clubId === clubId && m.userId === e.userId)).map(e => ({
      userId: e.userId, name: e.user.displayName || e.user.username,
      count: Math.min(row.target, distinctDays(byReader.get(e.userId) ?? [], readingCalendar(e.joinedAt).today, today)),
      awarded: awards.some(a => a.userId === e.userId && a.source === source(row.id)),
    }))
    return { ...row, club: club.name, canJoin: club.memberships.length > 0,
      mine: progress.find(e => e.userId === userId) ?? null,
      candidates: manager && club.managerId === userId ? progress.filter(e => e.userId !== userId && !e.awarded && e.count >= row.target) : [],
    }
  })
}

async function currentChallenge(tx: Prisma.TransactionClient, id: string, userId: string) {
  const challenge = await tx.clubChallenge.findFirst({
    where: { id, readingDays: true, target: { gt: 0 }, club: { memberships: { some: { ...member(userId), user: active } } } },
    select: { title: true, target: true, points: true, clubId: true, club: { select: { managerId: true } } },
  })
  if (!challenge) throw new ActivityError(403, 'عضویت تأییدشدهٔ باشگاه لازم است.')
  return challenge
}

export function joinChallenge(userId: string, challengeId: string) {
  return db.$transaction(async tx => {
    await currentChallenge(tx, challengeId, userId)
    await tx.challengeEntry.upsert({ where: { userId_challengeId: { userId, challengeId } },
      create: { userId, challengeId }, update: {} })
  }, { isolationLevel: 'Serializable' })
}

export async function issueTrophy(actorId: string, challengeId: string, userId: string, password?: string) {
  if (actorId === userId || !await hasLevelTwo(actorId)) throw new ActivityError(403, 'تأیید مدیر دیگری لازم است.')
  const proof = await verifyCurrentPassword(actorId, 'social', password)
  return db.$transaction(async tx => {
    await proof.assertCurrent({ social: tx })
    const challenge = await currentChallenge(tx, challengeId, userId)
    if (challenge.club.managerId !== actorId) throw new ActivityError(403, 'فقط مدیر همین باشگاه می‌تواند جام بدهد.')
    const entry = await tx.challengeEntry.findUnique({ where: { userId_challengeId: { userId, challengeId } } })
    if (!entry) throw new ActivityError(404, 'عضویت در چالش پیدا نشد.')
    const { today } = readingCalendar()
    const count = await tx.readingDay.count({ where: { userId, day: { gte: readingCalendar(entry.joinedAt).today, lte: today } } })
    if (count < challenge.target) throw new ActivityError(409, 'هدف چالش تکمیل نشده است.')
    const award = await tx.growthAward.create({ data: {
      userId, source: source(challengeId), issuedBy: actorId, kind: 'TROPHY', title: challenge.title,
    } })
    if (challenge.points) await tx.xpEvent.create({ data: {
      userId, kind: 'reading-challenge', refId: challengeId, day: today, points: challenge.points,
    } })
    await tx.governanceAudit.create({ data: { actorId, targetId: userId, scopeId: challenge.clubId,
      action: 'CHALLENGE_TROPHY_ISSUED', details: { awardId: award.id, challengeId, points: challenge.points } } })
  }, { isolationLevel: 'Serializable' })
}
