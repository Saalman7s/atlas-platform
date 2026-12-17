import { NextResponse } from 'next/server'
import { getClubScope } from '@/bonyad/lib/clubs/access'
import { accessVersion } from '@/lib/governance/access-events'
import { GovernanceError, governanceResponse } from '@/lib/governance/errors'

const headers = { 'Cache-Control': 'private, no-store' }

export async function GET() {
  try {
    const scope = await getClubScope()
    if (!scope) throw new GovernanceError('FORBIDDEN')
    const now = new Date()
    const grants = scope.actor.grants
      .filter((grant) => (!grant.startsAt || grant.startsAt <= now) && (!grant.expiresAt || grant.expiresAt > now)
        && (!grant.revokedAt || grant.revokedAt > now))
      .map((grant) => ({
        action: grant.action,
        resource: grant.resource,
        effect: grant.effect,
        scope: grant.scope,
        startsAt: grant.startsAt?.toISOString() ?? null,
        expiresAt: grant.expiresAt?.toISOString() ?? null,
      }))
    return NextResponse.json({
      version: 1,
      policyVersion: accessVersion(scope),
      userId: scope.userId,
      organizationId: scope.organizationId,
      role: scope.role,
      levelTwoVerified: scope.levelTwoVerified,
      grants,
    }, { headers })
  } catch (error) {
    return governanceResponse(error) ?? NextResponse.json({ error: 'مجوزهای مؤثر در دسترس نیستند.' }, { status: 500, headers })
  }
}
