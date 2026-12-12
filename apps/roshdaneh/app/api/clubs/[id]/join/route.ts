import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getViewer } from '@/lib/club-access'
import { queuePushToUsers } from '@/lib/push'

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const viewer = await getViewer()
  if (!viewer) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const club = await db.club.findUnique({ where: { id }, select: { id: true, name: true, managerId: true } })
  if (!club) return NextResponse.json({ error: 'باشگاه یافت نشد.' }, { status: 404 })

  const existing = await db.clubMembership.findUnique({
    where: { userId_clubId: { userId: viewer.id, clubId: id } },
  })

  if (existing && existing.status !== 'rejected') {
    return NextResponse.json({ status: existing.status, action: 'unchanged' })
  }

  if (existing) {
    await db.clubMembership.update({
      where: { userId_clubId: { userId: viewer.id, clubId: id } },
      data: { status: 'pending', requestedAt: new Date() },
    })
  } else {
    await db.clubMembership.create({
      data: { userId: viewer.id, clubId: id, status: 'pending' },
    })
  }

  // Let the club manager see the new request without opening the club.
  if (club.managerId && club.managerId !== viewer.id) {
    await db.notification
      .create({
        data: {
          userId: club.managerId,
          actorId: viewer.id,
          type: 'club_request',
          clubId: club.id,
          snippet: `درخواست عضویت جدید در باشگاه «${club.name}»`,
        },
      })
      .catch(() => {})
    await queuePushToUsers([club.managerId], {
      title: 'درخواست عضویت',
      body: `درخواست جدید در باشگاه «${club.name}»`,
      url: `/dashboard/roshdaneh/clubs/${club.id}?tab=members&focus=pending`,
      clubId: club.id,
    })
  }

  return NextResponse.json({ status: 'pending', action: 'requested' })
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const viewer = await getViewer()
  if (!viewer) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  await db.clubMembership.deleteMany({ where: { userId: viewer.id, clubId: id } })
  await db.club.updateMany({ where: { id, managerId: viewer.id }, data: { managerId: null } })
  return NextResponse.json({ status: null, action: 'left' })
}
