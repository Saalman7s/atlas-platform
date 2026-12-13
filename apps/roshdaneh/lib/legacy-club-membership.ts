import { NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { authorizeSocialClub, getViewer } from '@/lib/club-access'
import { verifyCurrentPassword } from '@/lib/governance/reauth'
import { hasLevelTwo } from '@/lib/governance/level-two'
import { GovernanceError, governanceResponse } from '@/lib/governance/errors'
import { queuePushToUsers } from '@/lib/push'

export const legacyClubMembershipChange = z.strictObject({
  status: z.enum(['pending', 'approved', 'rejected']).optional(),
  manager: z.boolean().optional(),
  reauthPassword: z.unknown().optional(),
}).refine(({ status, manager }) => Boolean(status) || manager === true)

export async function updateLegacyClubMember(id: string, userId: string, change: z.infer<typeof legacyClubMembershipChange>) {
  const viewer = await getViewer()
  if (!viewer) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const club = await db.club.findUnique({ where: { id }, select: { managerId: true, name: true } })
  if (!club) return NextResponse.json({ error: 'باشگاه یافت نشد.' }, { status: 404 })

  const { status, manager: makeManager } = change
  const resource = { id, managerId: club.managerId }
  if (status && !authorizeSocialClub(viewer, resource, { action: status === 'approved' ? 'approve' : 'reject', resource: 'social-club-roster' }, userId)) {
    return NextResponse.json({ error: 'اختیار تغییر وضعیت این عضویت لازم است.' }, { status: 403 })
  }
  if (makeManager && !authorizeSocialClub(viewer, resource, { action: 'assign', resource: 'social-club' })) {
    return NextResponse.json({ error: 'دسترسی ندارید.' }, { status: 403 })
  }

  const membership = await db.clubMembership.findUnique({
    where: { userId_clubId: { userId, clubId: id } },
    select: { userId: true, status: true },
  })
  if (!membership) return NextResponse.json({ error: 'عضویت یافت نشد.' }, { status: 404 })

  const data: { status?: 'pending' | 'approved' | 'rejected'; approvedAt?: Date | null; approvedById?: string | null } = {}
  if (status) {
    data.status = status
    data.approvedAt = status === 'approved' ? new Date() : null
    data.approvedById = status === 'approved' ? viewer.id : null
  }

  try {
    if (makeManager) {
      if (userId === viewer.id) throw new GovernanceError('SELF_ACTION')
      const proof = await verifyCurrentPassword(viewer.id, 'social', change.reauthPassword)
      await db.$transaction(async (tx) => {
        const [actor, target, currentClub, currentMembership] = await Promise.all([
          tx.user.findFirst({ where: { id: viewer.id, isActive: true, accountStatus: 'active' }, select: { id: true, role: true, isSuperuser: true } }),
          tx.user.findFirst({ where: { id: userId, isActive: true, accountStatus: 'active' }, select: { id: true } }),
          tx.club.findUnique({ where: { id }, select: { id: true, managerId: true } }),
          tx.clubMembership.findUnique({ where: { userId_clubId: { userId, clubId: id } }, select: { status: true } }),
        ])
        if (!actor || !currentClub || !authorizeSocialClub({ ...actor, levelTwoVerified: await hasLevelTwo(actor.id) }, currentClub, { action: 'assign', resource: 'social-club' })) throw new GovernanceError('FORBIDDEN')
        if (!target || !await hasLevelTwo(target.id)) throw new GovernanceError('TARGET_L2_REQUIRED')
        if ((status ?? currentMembership?.status) !== 'approved') throw new GovernanceError('FORBIDDEN')
        await proof.assertCurrent({ social: tx })
        if (status) await tx.clubMembership.update({ where: { userId_clubId: { userId, clubId: id } }, data })
        await tx.club.update({ where: { id }, data: { managerId: userId } })
        await tx.governanceAudit.create({ data: { actorId: viewer.id, targetId: userId, scopeId: id, action: 'SOCIAL_CLUB_MANAGER_SET', details: { previousManagerId: currentClub.managerId } } })
      }, { isolationLevel: 'Serializable' })
    } else if (status) {
      await db.clubMembership.update({ where: { userId_clubId: { userId, clubId: id } }, data })
    }
  } catch (error) {
    return governanceResponse(error) ?? NextResponse.json({ error: 'تغییر عضویت انجام نشد.' }, { status: 500 })
  }

  // Tell the user the result when the status really changes.
  if (status && status !== membership.status && status !== 'pending' && userId !== viewer.id) {
    const snippet =
      status === 'approved'
        ? `عضویت شما در باشگاه «${club.name}» تأیید شد.`
        : `درخواست عضویت شما در باشگاه «${club.name}» رد شد.`
    await db.notification
      .create({
        data: {
          userId,
          actorId: viewer.id,
          type: status === 'approved' ? 'club_approved' : 'club_rejected',
          clubId: id,
          snippet,
        },
      })
      .catch(() => {})
    await queuePushToUsers([userId], {
      title: status === 'approved' ? 'عضویت تأیید شد' : 'درخواست رد شد',
      body: snippet,
      url: `/dashboard/roshdaneh/clubs/${id}`,
      clubId: id,
      authorization: { kind: 'social-membership-result', clubId: id, status },
    })
  }

  return NextResponse.json({ ok: true })
}
