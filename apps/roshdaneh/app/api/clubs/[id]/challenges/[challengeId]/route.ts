import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { canManageClub, getViewer } from '@/lib/club-access'

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string; challengeId: string }> }) {
  const viewer = await getViewer()
  if (!viewer) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id, challengeId } = await params
  const club = await db.club.findUnique({ where: { id }, select: { id: true, managerId: true } })
  if (!club) return NextResponse.json({ error: 'باشگاه یافت نشد.' }, { status: 404 })
  if (!canManageClub(viewer, club)) return NextResponse.json({ error: 'دسترسی ندارید.' }, { status: 403 })

  await db.clubChallenge.deleteMany({ where: { id: challengeId, clubId: id } })
  return NextResponse.json({ ok: true })
}
