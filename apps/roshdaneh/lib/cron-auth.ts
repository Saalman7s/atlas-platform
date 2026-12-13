import { timingSafeEqual } from 'node:crypto'
import { NextResponse } from 'next/server'
import { getClubScope } from '@/bonyad/lib/clubs/access'
import { isOrgAdmin } from '@/bonyad/lib/permissions'

export async function getAttendanceJobAccess(request: Request, globalOnly = false) {
  const cronSecret = process.env.CRON_SECRET
  const provided = request.headers.get('x-cron-secret') || request.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
  if (cronSecret && provided) {
    const secret = Buffer.from(cronSecret)
    const received = Buffer.from(provided)
    if (secret.length === received.length && timingSafeEqual(secret, received)) return { organizationId: null }
  }
  const scope = await getClubScope()
  if (!scope || !isOrgAdmin(scope.role) || (globalOnly && scope.role !== 'SUPER_ADMIN')) {
    return NextResponse.json({ error: 'دسترسی مجاز نیست.' }, { status: 403 })
  }
  return { organizationId: scope.role === 'SUPER_ADMIN' ? null : scope.organizationId }
}
