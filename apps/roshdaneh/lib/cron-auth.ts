import { NextResponse } from 'next/server'
import { getClubScope } from '@/bonyad/lib/clubs/access'

export async function requireCronOrAdmin(request: Request): Promise<NextResponse | null> {
  const cronSecret = process.env.CRON_SECRET
  const provided = request.headers.get('x-cron-secret') || request.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
  const isCron = !!cronSecret && provided === cronSecret
  if (isCron) return null
  const scope = await getClubScope()
  if (!scope || (scope.role !== 'ADMIN' && scope.role !== 'SUPER_ADMIN')) {
    return NextResponse.json({ error: 'دسترسی مجاز نیست.' }, { status: 403 })
  }
  return null
}
