import { db } from '@/bonyad/lib/db'
import { hasApprovedOrganizationAccess } from '@/bonyad/lib/clubs/access'
import { actor, organization, ChatError } from '@/lib/messaging/access'
import { handle, json } from '@/lib/messaging/http'
import { credentials, feed } from '@/lib/messaging/transport'

export function POST(req: Request) {
  return handle(req, async () => {
    const id = await actor()
    const { organizationId, role } = await organization(id)
    const admin = role === 'ADMIN' || role === 'SUPER_ADMIN'
    if (!admin && !await hasApprovedOrganizationAccess(id, organizationId)) throw new ChatError(403)
    const clubs = await db.growthClub.findMany({ where: { organizationId,
      ...(!admin && { members: { some: { userId: id, status: 'ACTIVE' } } }) }, select: { id: true }, take: 100 })
    return json(credentials(id, [feed(organizationId), ...clubs.map(c => feed(organizationId, c.id))]))
  })
}
