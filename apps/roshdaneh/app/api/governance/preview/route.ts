import { NextResponse } from 'next/server'
import { getClubScope, loadClubScope } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'
import { accessVersion } from '@/lib/governance/access-events'
import { GovernanceError, governanceResponse } from '@/lib/governance/errors'
import { governanceNavigation } from '@/lib/governance/navigation'
import { canManageScopedRoles } from '@/lib/governance/scoped-role-management'

const headers = { 'Cache-Control': 'private, no-store' }

export async function GET(request: Request) {
  try {
    const viewer = await getClubScope()
    if (!viewer || !canManageScopedRoles(viewer)) throw new GovernanceError('FORBIDDEN')
    const userId = new URL(request.url).searchParams.get('userId')
    if (!userId || userId === viewer.userId) throw new GovernanceError('SELF_ACTION')
    const target = await db.user.findFirst({
      where: { id: userId, isActive: true, memberships: { some: { organizationId: viewer.organizationId, active: true } } },
      select: { id: true },
    })
    if (!target) throw new GovernanceError('SCOPE_NOT_FOUND')
    const scope = await loadClubScope(userId, viewer.organizationId)
    if (!scope) throw new GovernanceError('SCOPE_NOT_FOUND')
    const navigation = await governanceNavigation(userId, scope)
    const now = new Date()
    const grants = scope.actor.grants
      .filter((grant) => (!grant.startsAt || grant.startsAt <= now) && (!grant.expiresAt || grant.expiresAt > now)
        && (!grant.revokedAt || grant.revokedAt > now))
      .map(({ action, resource, effect, scope: grantScope, startsAt, expiresAt }) => ({
        action, resource, effect, scope: grantScope,
        startsAt: startsAt?.toISOString() ?? null, expiresAt: expiresAt?.toISOString() ?? null,
      }))
    return NextResponse.json({
      version: 1,
      preview: true,
      userId: scope.userId,
      organizationId: scope.organizationId,
      role: scope.role,
      levelTwoVerified: scope.levelTwoVerified,
      policyVersion: accessVersion(scope),
      navigation,
      grants,
    }, { headers })
  } catch (error) {
    return governanceResponse(error) ?? NextResponse.json({ error: 'پیش‌نمایش دسترسی در دسترس نیست.' }, { status: 500, headers })
  }
}
