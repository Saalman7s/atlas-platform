import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { canManageClub, getViewer } from '@/lib/club-access'
import { queuePushToUsers } from '@/lib/push'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const viewer = await getViewer()
  if (!viewer) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const club = await db.club.findUnique({ where: { id }, select: { id: true, name: true, managerId: true } })
  if (!club) return NextResponse.json({ error: 'باشگاه یافت نشد.' }, { status: 404 })
  if (!canManageClub(viewer, club)) return NextResponse.json({ error: 'دسترسی ندارید.' }, { status: 403 })

  const body = await req.json().catch(() => ({}))
  const title = typeof body.title === 'string' ? body.title.trim().slice(0, 100) : ''
  if (title.length < 2) return NextResponse.json({ error: 'عنوان چالش کوتاه است.' }, { status: 400 })

  const description = typeof body.description === 'string' ? body.description.trim().slice(0, 1000) : ''
  const target = Number.isFinite(Number(body.target)) ? Math.max(0, Math.min(10000, Math.floor(Number(body.target)))) : 0
  const points = Number.isFinite(Number(body.points)) ? Math.max(0, Math.min(10000, Math.floor(Number(body.points)))) : 0
  const readingDays = body.readingDays === true
  if (readingDays && (!Number.isInteger(body.target) || body.target < 1 || body.target > 10000)) {
    return NextResponse.json({ error: 'هدف مطالعه باید یک تا ده هزار روز باشد.' }, { status: 422 })
  }
  const sortOrder = await db.clubChallenge.count({ where: { clubId: id } })

  const challenge = await db.clubChallenge.create({
    data: { clubId: id, title, description, target, points, readingDays, sortOrder },
  })

  // Tell the approved members about the new challenge.
  const members = await db.clubMembership.findMany({
    where: { clubId: id, status: 'approved', userId: { not: viewer.id } },
    select: { userId: true },
  })
  const snippet = `چالش جدید در باشگاه «${club.name}»: ${title}`.slice(0, 200)
  if (members.length > 0) {
    await db.notification
      .createMany({
        data: members.map((m) => ({
          userId: m.userId,
          actorId: viewer.id,
          type: 'club_challenge',
          clubId: id,
          snippet,
        })),
      })
      .catch(() => {})
    await queuePushToUsers(members.map((m) => m.userId), {
      title: 'چالش جدید باشگاه',
      body: snippet,
      url: `/dashboard/roshdaneh/clubs/${id}?tab=challenges`,
      clubId: id,
    })
  }

  return NextResponse.json({ challenge: { id: challenge.id, title, description, target, points } }, { status: 201 })
}
