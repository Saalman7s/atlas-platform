import { attendanceListAssign, canAccessOrganization } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'
import { attendanceListResponse, json, listIdentity } from '@/lib/attendance-lists/http'
import { searchListSources } from '@/lib/attendance-lists/roster'
import { GovernanceError } from '@/lib/governance/errors'

export async function GET(request: Request) {
  return attendanceListResponse(async () => {
    const scope = await listIdentity()
    if (!scope.levelTwoVerified || !canAccessOrganization(scope, attendanceListAssign)) throw new GovernanceError('FORBIDDEN')
    const query = new URL(request.url).searchParams.get('q')?.trim().slice(0, 100)
    return json({ sources: query && query.length >= 2 ? await searchListSources(db, scope.organizationId, query) : [] })
  })
}
