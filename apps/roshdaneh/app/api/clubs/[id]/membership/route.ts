import { NextResponse } from 'next/server'
import { getClubScope, hasApprovedOrganizationAccess } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'
import { canRemoveActiveOwner } from '@/bonyad/lib/clubs/policy'
import { isOrgAdmin } from '@/bonyad/lib/permissions'

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })
  const approved = isOrgAdmin(scope.role) || await hasApprovedOrganizationAccess(scope.userId, scope.organizationId)
  if (!approved) return NextResponse.json({ error: 'درخواست عضویت مجموعه باید تأیید شده باشد.' }, { status: 403 })
  const { id: clubId } = await context.params
  const club = await db.growthClub.findFirst({ where: { id: clubId, organizationId: scope.organizationId }, select: { id: true, capacity: true, status: true } })
  if (!club) return NextResponse.json({ error: 'باشگاه در مجموعهٔ جاری پیدا نشد.' }, { status: 404 })
  if (club.status !== 'OPEN') return NextResponse.json({ error: 'این باشگاه اکنون عضو جدید نمی‌پذیرد.' }, { status: 409 })
  try {
    const membership = await db.$transaction(async (tx) => {
      const currentOrganization = await tx.organization.findFirst({ where: { id: scope.organizationId, active: true }, select: { id: true } })
      if (!currentOrganization) throw new Error('ORGANIZATION_ACCESS_REVOKED')
      if (scope.role === 'SUPER_ADMIN') {
        const user = await tx.user.findUnique({ where: { id: scope.userId }, select: { role: true } })
        if (user?.role !== 'SUPER_ADMIN') throw new Error('ORGANIZATION_ACCESS_REVOKED')
      } else {
        const organizationMembership = await tx.organizationMembership.findUnique({
          where: { userId_organizationId: { userId: scope.userId, organizationId: scope.organizationId } },
          select: { role: true, active: true, organization: { select: { active: true } } },
        })
        if (!organizationMembership?.active || !organizationMembership.organization.active || organizationMembership.role !== scope.role) {
          throw new Error('ORGANIZATION_ACCESS_REVOKED')
        }
      }
      if (!['ADMIN', 'SUPER_ADMIN'].includes(scope.role)) {
        const application = await tx.registrationApplication.findUnique({ where: { userId: scope.userId }, select: { organizationId: true, status: true } })
        if (application?.organizationId !== scope.organizationId || application.status !== 'APPROVED') throw new Error('ORGANIZATION_ACCESS_REVOKED')
      }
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
    if (error instanceof Error && error.message === 'ORGANIZATION_ACCESS_REVOKED') return NextResponse.json({ error: 'دسترسی عضویت شما تغییر کرده است؛ صفحه را تازه‌سازی کنید.' }, { status: 403 })
    if (error instanceof Error && error.message === 'CLUB_CLOSED') return NextResponse.json({ error: 'این باشگاه اکنون عضو جدید نمی‌پذیرد.' }, { status: 409 })
    if (error instanceof Error && error.message === 'MEMBERSHIP_EXISTS') return NextResponse.json({ error: 'عضویت یا درخواست شما قبلاً ثبت شده است.' }, { status: 409 })
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2034') return NextResponse.json({ error: 'ظرفیت هم‌زمان تغییر کرد؛ دوباره تلاش کنید.' }, { status: 409 })
    return NextResponse.json({ error: 'ثبت درخواست عضویت انجام نشد.' }, { status: 500 })
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })
  const { id: clubId } = await context.params
  try {
    await db.$transaction(async (tx) => {
      const membership = await tx.growthClubMember.findFirst({
        where: { clubId, userId: scope.userId, club: { organizationId: scope.organizationId } },
        select: { id: true, role: true, status: true },
      })
      if (!membership || membership.status === 'INACTIVE') throw new Error('MEMBERSHIP_NOT_ACTIVE')
      if (membership.role === 'OWNER') {
        const otherOwners = await tx.growthClubMember.count({ where: { clubId, userId: { not: scope.userId }, role: 'OWNER', status: 'ACTIVE' } })
        if (!canRemoveActiveOwner(membership.role, otherOwners)) throw new Error('LAST_OWNER')
      }
      const updated = await tx.growthClubMember.updateMany({
        where: { id: membership.id, status: membership.status, role: membership.role },
        data: { status: 'INACTIVE', role: 'MEMBER' },
      })
      if (!updated.count) throw new Error('MEMBERSHIP_CHANGED')
    }, { isolationLevel: 'Serializable' })
  } catch (error) {
    if (error instanceof Error && error.message === 'MEMBERSHIP_NOT_ACTIVE') return NextResponse.json({ error: 'عضویت فعالی برای لغو پیدا نشد.' }, { status: 404 })
    if (error instanceof Error && error.message === 'LAST_OWNER') return NextResponse.json({ error: 'ابتدا مالک دیگری برای باشگاه تعیین کنید.' }, { status: 409 })
    if (error instanceof Error && error.message === 'MEMBERSHIP_CHANGED') return NextResponse.json({ error: 'عضویت هم‌زمان تغییر کرد؛ فهرست را تازه‌سازی کنید.' }, { status: 409 })
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2034') return NextResponse.json({ error: 'مالکیت هم‌زمان تغییر کرد؛ فهرست را تازه‌سازی کنید.' }, { status: 409 })
    return NextResponse.json({ error: 'لغو عضویت انجام نشد.' }, { status: 500 })
  }
  return NextResponse.json({ success: true })
}
