import { z } from 'zod'
import { canReviewAttendanceExcuse, loadClubScope, type ClubScope } from '@/bonyad/lib/clubs/access'
import { db, type Prisma } from '@/bonyad/lib/db'
import { recordAttendanceAudit } from '@/lib/attendance-audit'
import { GovernanceError } from '@/lib/governance/errors'

export const reviewSchema = z.object({ action: z.enum(['approve', 'reject']), reviewNote: z.string().trim().max(300).optional() })
const select = {
  id: true, clubId: true, sessionId: true, membershipId: true, status: true,
  membership: { select: { userId: true, user: { select: { name: true } } } },
  session: { select: { archivedAt: true } },
} as const

type Excuse = Prisma.AttendanceExcuseRequestGetPayload<{ select: typeof select }>
type Review = z.infer<typeof reviewSchema>

async function persistReview(tx: Prisma.TransactionClient, actor: ClubScope, excuse: Excuse, input: Review) {
  if (excuse.status !== 'PENDING') throw new GovernanceError('ATTENDANCE_LIST_CONFLICT')
  if (excuse.session?.archivedAt) throw new GovernanceError('ATTENDANCE_LIST_ARCHIVED')
  const approved = input.action === 'approve'
  if (approved && excuse.sessionId) {
    const session = await tx.growthClubAttendanceSession.updateMany({
      where: { id: excuse.sessionId, organizationId: actor.organizationId, clubId: excuse.clubId, archivedAt: null }, data: { version: { increment: 1 } },
    })
    if (!session.count) throw new GovernanceError('ATTENDANCE_LIST_ARCHIVED')
    await tx.growthClubAttendanceRecord.updateMany({ where: { sessionId: excuse.sessionId, membershipId: excuse.membershipId },
      data: { status: 'EXCUSED', lateMinutes: null, arrivalTime: null } })
  }
  const reviewNote = input.reviewNote || null
  const changed = await tx.attendanceExcuseRequest.update({ where: { id: excuse.id, status: 'PENDING' },
    data: { status: approved ? 'APPROVED' : 'REJECTED', reviewedById: actor.userId, reviewedAt: new Date(), reviewNote } })
  await recordAttendanceAudit(tx, { organizationId: actor.organizationId, clubId: excuse.clubId, sessionId: excuse.sessionId, actorId: actor.userId,
    action: approved ? 'EXCUSE_APPROVE' : 'EXCUSE_REJECT', details: { requestId: excuse.id, userName: excuse.membership.user.name, reviewNote },
  })
  return changed
}

export async function reviewOne(scope: ClubScope, id: string, input: Review) {
  return db.$transaction(async (tx) => {
    const actor = await loadClubScope(scope.userId, scope.organizationId, tx)
    const excuse = await tx.attendanceExcuseRequest.findFirst({ where: { id, organizationId: scope.organizationId }, select })
    if (!excuse) throw new GovernanceError('ATTENDANCE_LIST_NOT_FOUND')
    if (!actor || !canReviewAttendanceExcuse(actor, excuse.clubId, input.action, excuse.membership.userId)) throw new GovernanceError('FORBIDDEN')
    return persistReview(tx, actor, excuse, input)
  }, { isolationLevel: 'Serializable' })
}

export async function reviewBatch(scope: ClubScope, ids: string[], input: Review) {
  return db.$transaction(async (tx) => {
    const actor = await loadClubScope(scope.userId, scope.organizationId, tx)
    if (!actor) throw new GovernanceError('FORBIDDEN')
    const pending = await tx.attendanceExcuseRequest.findMany({ where: { organizationId: scope.organizationId, id: { in: ids }, status: 'PENDING' }, select })
    let updated = 0
    for (const excuse of pending) {
      if (excuse.session?.archivedAt || !canReviewAttendanceExcuse(actor, excuse.clubId, input.action, excuse.membership.userId)) continue
      await persistReview(tx, actor, excuse, input)
      updated++
    }
    return updated
  }, { isolationLevel: 'Serializable' })
}
