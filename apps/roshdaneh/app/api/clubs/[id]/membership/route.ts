import { NextResponse } from 'next/server'
import { canAccessOrganization, clubCreate, directoryView, getClubScope, hasApprovedOrganizationAccess, loadClubScope } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'
import { confirmClubRoleChange, isPrivilegedClubRole, requireAlternateClubOwner } from '@/lib/governance/club-privilege'
import { governanceResponse } from '@/lib/governance/errors'

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const scope = await getClubScope()
  if (!scope || !canAccessOrganization(scope, directoryView)) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })
  const approved = canAccessOrganization(scope, clubCreate) || await hasApprovedOrganizationAccess(scope.userId, scope.organizationId)
  if (!approved) return NextResponse.json({ error: 'درخواست عضویت مجموعه باید تأیید شده باشد.' }, { status: 403 })
  const { id: clubId } = await context.params
  const club = await db.growthClub.findFirst({ where: { id: clubId, organizationId: scope.organizationId }, select: { id: true, capacity: true, status: true } })
  if (!club) return NextResponse.json({ error: 'باشگاه در مجموعهٔ جاری پیدا نشد.' }, { status: 404 })
  if (club.status !== 'OPEN') return NextResponse.json({ error: 'این باشگاه اکنون عضو جدید نمی‌پذیرد.' }, { status: 409 })
  try {
    const membership = await db.$transaction(async (tx) => {
      const currentScope = await loadClubScope(scope.userId, scope.organizationId, tx)
      if (!currentScope || !canAccessOrganization(currentScope, directoryView)) throw new Error('ORGANIZATION_ACCESS_REVOKED')
      if (!canAccessOrganization(currentScope, clubCreate)) {
        const application = await tx.registrationApplication.findUnique({ where: { userId: scope.userId }, select: { organizationId: true, status: true } })
        if (application?.organizationId !== scope.organizationId || application.status !== 'APPROVED') throw new Error('ORGANIZATION_ACCESS_REVOKED')
      }
      const current = await tx.growthClub.findFirst({ where: { id: club.id, organizationId: scope.organizationId } })
      if (!current) throw new Error('ORGANIZATION_ACCESS_REVOKED')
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

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const scope = await getClubScope()
  if (!scope || !canAccessOrganization(scope, directoryView)) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })
  const { id: clubId } = await context.params
  const body = await request.json().catch(() => null)
  try {
    await db.$transaction(async (tx) => {
      const currentScope = await loadClubScope(scope.userId, scope.organizationId, tx)
      if (!currentScope || !canAccessOrganization(currentScope, directoryView)) throw new Error('ORGANIZATION_ACCESS_REVOKED')
      const membership = await tx.growthClubMember.findFirst({
        where: { clubId, userId: scope.userId, club: { organizationId: scope.organizationId } },
        select: { id: true, role: true, status: true },
      })
      if (!membership || membership.status === 'INACTIVE') throw new Error('MEMBERSHIP_NOT_ACTIVE')
      if (isPrivilegedClubRole(membership.role)) {
        await confirmClubRoleChange(tx, scope.userId, scope.userId, body?.reauthPassword, false)
      }
      if (membership.role === 'OWNER' && membership.status === 'ACTIVE') {
        await requireAlternateClubOwner(tx, scope.organizationId, clubId, scope.userId)
      }
      const updated = await tx.growthClubMember.updateMany({
        where: { id: membership.id, status: membership.status, role: membership.role },
        data: { status: 'INACTIVE', role: 'MEMBER' },
      })
      if (!updated.count) throw new Error('MEMBERSHIP_CHANGED')
      if (isPrivilegedClubRole(membership.role)) await tx.governanceAudit.create({ data: { actorId: scope.userId, targetId: scope.userId, scopeId: scope.organizationId, action: 'CLUB_ROLE_RELINQUISH', details: { clubId, role: membership.role } } })
    }, { isolationLevel: 'Serializable' })
  } catch (error) {
    const denied = governanceResponse(error)
    if (denied) return denied
    if (error instanceof Error && error.message === 'ORGANIZATION_ACCESS_REVOKED') return NextResponse.json({ error: 'دسترسی عضویت شما تغییر کرده است؛ صفحه را تازه‌سازی کنید.' }, { status: 403 })
    if (error instanceof Error && error.message === 'MEMBERSHIP_NOT_ACTIVE') return NextResponse.json({ error: 'عضویت فعالی برای لغو پیدا نشد.' }, { status: 404 })
    if (error instanceof Error && error.message === 'MEMBERSHIP_CHANGED') return NextResponse.json({ error: 'عضویت هم‌زمان تغییر کرد؛ فهرست را تازه‌سازی کنید.' }, { status: 409 })
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2034') return NextResponse.json({ error: 'مالکیت هم‌زمان تغییر کرد؛ فهرست را تازه‌سازی کنید.' }, { status: 409 })
    return NextResponse.json({ error: 'لغو عضویت انجام نشد.' }, { status: 500 })
  }
  return NextResponse.json({ success: true })
}
