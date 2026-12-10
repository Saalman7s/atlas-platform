import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getViewer } from '@/lib/club-access'
import { queuePushToUsers } from '@/lib/push'

const STATUSES = new Set(['pending', 'approved', 'rejected'])

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string; userId: string }> }) {
  const viewer = await getViewer()
  if (!viewer) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id, userId } = await params
  const club = await db.club.findUnique({ where: { id }, select: { managerId: true, name: true } })
  if (!club) return NextResponse.json({ error: 'باشگاه یافت نشد.' }, { status: 404 })

  const body = await req.json().catch(() => ({}))
  const status = typeof body.status === 'string' && STATUSES.has(body.status) ? body.status : undefined
  const makeManager = body.manager === true
  const isManager = club.managerId === viewer.id

  if (status && !isManager) {
    return NextResponse.json({ error: 'فقط مدیر باشگاه می‌تواند وضعیت عضویت را تغییر دهد.' }, { status: 403 })
  }
  if (makeManager && !viewer.isSuperuser && !isManager) {
    return NextResponse.json({ error: 'دسترسی ندارید.' }, { status: 403 })
  }

  const membership = await db.clubMembership.findUnique({
    where: { userId_clubId: { userId, clubId: id } },
    select: { userId: true, status: true },
  })
  if (!membership) return NextResponse.json({ error: 'عضویت یافت نشد.' }, { status: 404 })

  const data: { status?: 'pending' | 'approved' | 'rejected'; approvedAt?: Date | null; approvedById?: string | null } = {}
  if (status) {
    data.status = status
    data.approvedAt = status === 'approved' ? new Date() : null
    data.approvedById = status === 'approved' ? viewer.id : null
  }

  if (Object.keys(data).length) {
    await db.clubMembership.update({ where: { userId_clubId: { userId, clubId: id } }, data })
  }

  if (makeManager) {
    await db.club.update({ where: { id }, data: { managerId: userId } })
  }

  // Tell the user the result when the status really changes.
  if (status && status !== membership.status && status !== 'pending' && userId !== viewer.id) {
    const snippet =
      status === 'approved'
        ? `عضویت شما در باشگاه «${club.name}» تأیید شد.`
        : `درخواست عضویت شما در باشگاه «${club.name}» رد شد.`
    await db.notification
      .create({
        data: {
          userId,
          actorId: viewer.id,
          type: status === 'approved' ? 'club_approved' : 'club_rejected',
          clubId: id,
          snippet,
        },
      })
      .catch(() => {})
    await queuePushToUsers([userId], {
      title: status === 'approved' ? 'عضویت تأیید شد' : 'درخواست رد شد',
      body: snippet,
      url: `/dashboard/roshdaneh/clubs/${id}`,
      clubId: id,
    })
  }

  return NextResponse.json({ ok: true })
}
