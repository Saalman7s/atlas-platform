import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { authorizeSocialClub, getViewer } from '@/lib/club-access'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const viewer = await getViewer()
  if (!viewer) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const club = await db.club.findUnique({ where: { id }, select: { id: true, managerId: true } })
  if (!club) return NextResponse.json({ error: 'باشگاه یافت نشد.' }, { status: 404 })
  if (!authorizeSocialClub(viewer, club, { action: 'view', resource: 'social-club-roster' })) return NextResponse.json({ error: 'فقط مدیر باشگاه به فهرست اعضا دسترسی دارد.' }, { status: 403 })

  const members = await db.clubMembership.findMany({
    where: { clubId: id },
    include: { user: { select: { id: true, username: true, displayName: true, avatarUrl: true } } },
    orderBy: [{ status: 'asc' }, { requestedAt: 'desc' }],
  })

  return NextResponse.json({
    members: members.map((m) => ({
      userId: m.userId,
      username: m.user.username,
      displayName: m.user.displayName,
      avatarUrl: m.user.avatarUrl,
      status: m.status,
      requestedAt: m.requestedAt,
      isManager: club.managerId === m.userId,
    })),
  })
}
