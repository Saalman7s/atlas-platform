import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getViewer } from '@/lib/club-access'

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const viewer = await getViewer()
  if (!viewer) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const club = await db.club.findUnique({ where: { id }, select: { id: true } })
  if (!club) return NextResponse.json({ error: 'باشگاه یافت نشد.' }, { status: 404 })

  const existing = await db.clubMembership.findUnique({
    where: { userId_clubId: { userId: viewer.id, clubId: id } },
  })

  if (existing) {
    if (existing.status === 'rejected') {
      const updated = await db.clubMembership.update({
        where: { userId_clubId: { userId: viewer.id, clubId: id } },
        data: { status: 'pending', requestedAt: new Date() },
      })
      return NextResponse.json({ status: updated.status, action: 'requested' })
    }
    return NextResponse.json({ status: existing.status, action: 'unchanged' })
  }

  const membership = await db.clubMembership.create({
    data: { userId: viewer.id, clubId: id, status: 'pending' },
  })
  return NextResponse.json({ status: membership.status, action: 'requested' })
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const viewer = await getViewer()
  if (!viewer) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  await db.clubMembership.deleteMany({ where: { userId: viewer.id, clubId: id } })
  await db.club.updateMany({ where: { id, managerId: viewer.id }, data: { managerId: null } })
  return NextResponse.json({ status: null, action: 'left' })
}
