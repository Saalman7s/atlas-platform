import { NextResponse } from 'next/server'
import { getClubScope, canManageClub } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })
  const { id: clubId } = await context.params
  const club = await db.growthClub.findFirst({
    where: { id: clubId, organizationId: scope.organizationId },
    select: {
      id: true, slug: true, name: true, summary: true, description: true, category: true,
      capacity: true, meetingDay: true, status: true, icon: true,
    },
  })
  if (!club) return NextResponse.json({ error: 'باشگاه در مجموعهٔ جاری پیدا نشد.' }, { status: 404 })
  if (!await canManageClub(scope.userId, scope.organizationId, club.id, scope.role)) return NextResponse.json({ error: 'مدیر این باشگاه نیستید.' }, { status: 403 })
  const actor = scope.role === 'ADMIN' || scope.role === 'SUPER_ADMIN' ? null : await db.growthClubMember.findFirst({ where: { clubId, userId: scope.userId, status: 'ACTIVE' }, select: { role: true } })
  const members = await db.growthClubMember.findMany({
    where: { clubId }, orderBy: [{ status: 'asc' }, { joinedAt: 'asc' }],
    select: { id: true, role: true, status: true, joinedAt: true, user: { select: { id: true, name: true } } },
  })
  return NextResponse.json({ club, canDelegate: scope.role === 'ADMIN' || scope.role === 'SUPER_ADMIN' || actor?.role === 'OWNER', members })
}
