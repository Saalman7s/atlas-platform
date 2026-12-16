import { getServerSession } from 'next-auth'
import { authOptions } from '@/bonyad/lib/auth'
import { db } from '@/bonyad/lib/db'
import { assertVerifiedPlatformAdministrator } from '@/lib/governance/foundation-admin'
import { assertSocialAdministrator } from '@/lib/governance/social-admin'
import { governanceResponse } from '@/lib/governance/errors'

export async function GET() {
  try {
    const user = (await getServerSession(authOptions))?.user
    if (!user?.id) return Response.json({}, { status: 401 })
    await assertSocialAdministrator(user.id)
    await assertVerifiedPlatformAdministrator(user.id)
    const organizations = await db.organization.findMany({
      where: { active: true }, select: { id: true, name: true, slug: true }, orderBy: [{ name: 'asc' }, { id: 'asc' }],
    })
    return Response.json({ organizations, current: user.organizationId }, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (error) {
    return governanceResponse(error) ?? Response.json({}, { status: 503 })
  }
}
