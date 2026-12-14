import { NextResponse } from 'next/server'
import { canAccessClub, clubActivityModerate, getClubScope, loadClubScope } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'
import { auditFoundation } from '@/lib/governance/foundation-admin'
import { GovernanceError, governanceResponse } from '@/lib/governance/errors'

const headers = { 'Cache-Control': 'private, no-store' }

export async function DELETE(_request: Request, context: { params: Promise<{ id: string; activityId: string }> }) {
  const identity = await getClubScope()
  if (!identity) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403, headers })
  const { id: clubId, activityId } = await context.params
  try {
    await db.$transaction(async (tx) => {
      const current = await loadClubScope(identity.userId, identity.organizationId, tx, clubId)
      if (!current || !canAccessClub(current, clubId, clubActivityModerate)) throw new GovernanceError('FORBIDDEN')
      const hidden = await tx.growthPost.updateMany({
        where: { id: activityId, clubId, organizationId: current.organizationId, status: 'PUBLISHED', club: { organizationId: current.organizationId } },
        data: { status: 'HIDDEN' },
      })
      if (!hidden.count) throw new GovernanceError('SCOPE_NOT_FOUND')
      await auditFoundation(tx, current, activityId, 'CLUB_ACTIVITY_HIDE', { clubId })
    }, { isolationLevel: 'Serializable' })
    return NextResponse.json({ success: true }, { headers })
  } catch (error) {
    return governanceResponse(error) ?? NextResponse.json({ error: 'بایگانی فعالیت انجام نشد.' }, { status: 503, headers })
  }
}
