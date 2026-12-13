import { NextResponse } from 'next/server'
import { canAccessOrganization, clubAccessWhere, getClubScope } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'

export async function GET(request: Request) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })

  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status') ?? undefined
  const clubId = searchParams.get('clubId') ?? undefined

  const clubs = await db.growthClub.findMany({
    where: {
      ...clubAccessWhere(scope, { action: 'view', resource: 'attendance-excuse' }),
      ...(clubId ? { id: clubId } : {}),
    },
    select: { id: true },
  })
  const clubIds = clubs.map((c) => c.id)
  if (clubId && !clubIds.includes(clubId)) return NextResponse.json({ error: 'دسترسی ندارید.' }, { status: 403 })

  const requests = await db.attendanceExcuseRequest.findMany({
    where: {
      organizationId: scope.organizationId,
      clubId: { in: clubIds },
      ...(status ? { status } : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: {
      membership: { select: { user: { select: { name: true } } } },
      session: { select: { title: true, sessionDate: true } },
      requestedBy: { select: { name: true } },
    },
  })

  return NextResponse.json({ requests })
}

export async function POST(request: Request) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })

  const body = await request.json().catch(() => null)
  const clubId = body?.clubId
  const membershipId = body?.membershipId
  const reason = (body?.reason ?? '').trim()
  const sessionId = body?.sessionId ?? null

  if (!clubId || !membershipId || !reason) return NextResponse.json({ error: 'اطلاعات ناقص است.' }, { status: 422 })
  if (reason.length > 500) return NextResponse.json({ error: 'دلیل بسیار طولانی است.' }, { status: 422 })

  const club = await db.growthClub.findFirst({ where: { id: clubId, organizationId: scope.organizationId }, select: { id: true } })
  if (!club) return NextResponse.json({ error: 'باشگاه پیدا نشد.' }, { status: 404 })

  const member = await db.growthClubMember.findFirst({ where: { id: membershipId, clubId, status: 'ACTIVE' }, select: { id: true, userId: true } })
  if (!member) return NextResponse.json({ error: 'عضو فعال پیدا نشد.' }, { status: 404 })

  // Only the member themselves (or admin) can request
  if (member.userId !== scope.userId && !canAccessOrganization(scope, { action: 'create', resource: 'attendance-excuse' })) {
    return NextResponse.json({ error: 'فقط خود عضو یا مدیر می‌تواند درخواست عذر بدهد.' }, { status: 403 })
  }

  if (sessionId && (typeof sessionId !== 'string' || !await db.growthClubAttendanceSession.findFirst({
    where: { id: sessionId, clubId, organizationId: scope.organizationId, archivedAt: null }, select: { id: true },
  }))) return NextResponse.json({ error: 'جلسه در این باشگاه پیدا نشد.' }, { status: 404 })

  const created = await db.attendanceExcuseRequest.create({
    data: {
      organizationId: scope.organizationId,
      clubId,
      sessionId,
      membershipId,
      requestedById: scope.userId,
      reason,
    },
  })
  return NextResponse.json({ request: created }, { status: 201 })
}
