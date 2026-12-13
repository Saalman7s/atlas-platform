import { NextResponse } from 'next/server'
import { canAccessOrganization, getClubScope } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'

export async function GET(_request: Request, context: { params: Promise<{ userId: string }> }) {
  const scope = await getClubScope()
  if (!scope || !canAccessOrganization(scope, { action: 'view', resource: 'profile' })) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })
  const { userId } = await context.params
  const user = await db.user.findFirst({ where: { id: userId, organizationId: scope.organizationId, isActive: true }, select: { avatarData: true, avatarMimeType: true } })
  if (!user?.avatarData || !user.avatarMimeType) return NextResponse.json({ error: 'تصویر پروفایل ثبت نشده است.' }, { status: 404 })
  return new Response(new Uint8Array(user.avatarData), { headers: { 'Content-Type': user.avatarMimeType, 'Cache-Control': 'private, no-store, max-age=0', 'X-Content-Type-Options': 'nosniff' } })
}
