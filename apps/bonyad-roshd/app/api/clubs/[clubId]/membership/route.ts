import { NextResponse } from 'next/server'
import { getClubScope, hasApprovedOrganizationAccess } from '@/lib/clubs/access'
import { db } from '@/lib/db'

export async function POST(_request: Request, context: { params: Promise<{ clubId: string }> }) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })
  const approved = scope.role === 'ADMIN' || scope.role === 'SUPER_ADMIN' || await hasApprovedOrganizationAccess(scope.userId, scope.organizationId)
  if (!approved) return NextResponse.json({ error: 'درخواست عضویت مجموعه باید تأیید شده باشد.' }, { status: 403 })
  const { clubId } = await context.params
  const club = await db.growthClub.findFirst({ where: { id: clubId, organizationId: scope.organizationId }, select: { id: true, capacity: true, status: true } })
  if (!club) return NextResponse.json({ error: 'باشگاه در مجموعهٔ جاری پیدا نشد.' }, { status: 404 })
  if (club.status !== 'OPEN') return NextResponse.json({ error: 'این باشگاه اکنون عضو جدید نمی‌پذیرد.' }, { status: 409 })
  try {
    const membership = await db.$transaction(async (tx) => {
      const current = await tx.growthClub.findUniqueOrThrow({ where: { id: club.id } })
      if (current.status !== 'OPEN') throw new Error('CLUB_CLOSED')
      const previous = await tx.growthClubMember.findUnique({ where: { clubId_userId: { clubId, userId: scope.userId } }, select: { status: true } })
      if (previous && previous.status !== 'INACTIVE') throw new Error('MEMBERSHIP_EXISTS')
      if (current.capacity !== null) {
        const reserved = await tx.growthClubMember.count({ where: { clubId, status: { in: ['ACTIVE', 'REQUESTED'] } } })
        if (reserved >= current.capacity) throw new Error('CLUB_FULL')
      }
      return tx.growthClubMember.upsert({
        where: { clubId_userId: { clubId, userId: scope.userId } },
        update: { status: 'REQUESTED', role: 'MEMBER', joinedAt: new Date() },
        create: { clubId, userId: scope.userId, status: 'REQUESTED', role: 'MEMBER' },
        select: { id: true, status: true },
      })
    }, { isolationLevel: 'Serializable' })
    return NextResponse.json({ membership }, { status: 201 })
  } catch (error) {
    if (error instanceof Error && error.message === 'CLUB_FULL') return NextResponse.json({ error: 'ظرفیت باشگاه تکمیل است.' }, { status: 409 })
    if (error instanceof Error && error.message === 'CLUB_CLOSED') return NextResponse.json({ error: 'این باشگاه اکنون عضو جدید نمی‌پذیرد.' }, { status: 409 })
    if (error instanceof Error && error.message === 'MEMBERSHIP_EXISTS') return NextResponse.json({ error: 'عضویت یا درخواست شما قبلاً ثبت شده است.' }, { status: 409 })
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2034') return NextResponse.json({ error: 'ظرفیت هم‌زمان تغییر کرد؛ دوباره تلاش کنید.' }, { status: 409 })
    return NextResponse.json({ error: 'ثبت درخواست عضویت انجام نشد.' }, { status: 500 })
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ clubId: string }> }) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })
  const { clubId } = await context.params
  const membership = await db.growthClubMember.findFirst({
    where: { clubId, userId: scope.userId, club: { organizationId: scope.organizationId } },
    select: { id: true, role: true, status: true },
  })
  if (!membership || membership.status === 'INACTIVE') return NextResponse.json({ error: 'عضویت فعالی برای لغو پیدا نشد.' }, { status: 404 })
  if (membership.role === 'OWNER') {
    const otherOwners = await db.growthClubMember.count({ where: { clubId, userId: { not: scope.userId }, role: 'OWNER', status: 'ACTIVE' } })
    if (otherOwners === 0) return NextResponse.json({ error: 'ابتدا مالک دیگری برای باشگاه تعیین کنید.' }, { status: 409 })
  }
  await db.growthClubMember.update({ where: { id: membership.id }, data: { status: 'INACTIVE', role: 'MEMBER' } })
  return NextResponse.json({ success: true })
}
