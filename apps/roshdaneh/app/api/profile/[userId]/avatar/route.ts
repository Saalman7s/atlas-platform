import { NextResponse } from 'next/server'
import { canAccessOrganization, getClubScope } from '@/bonyad/lib/clubs/access'
import { readAvatar } from '@/lib/storage/domain'

export async function GET(_request: Request, context: { params: Promise<{ userId: string }> }) {
  const scope = await getClubScope()
  if (!scope || !canAccessOrganization(scope, { action: 'view', resource: 'profile' })) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })
  const { userId } = await context.params
  return readAvatar(userId, scope.organizationId)
}
