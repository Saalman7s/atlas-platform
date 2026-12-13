import { NextResponse } from 'next/server'
import { z } from 'zod'
import { recordAttendanceAudit } from '@/lib/attendance-audit'
import { getClubScope, canAccessClub, membershipManage, memberRoleAssign, ownerRoleAssign } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'
import { isClubMembershipWriteConflict, resolveAttendanceClubManager } from '@/bonyad/lib/clubs/attendance-membership'
import { confirmClubRoleChange, isPrivilegedClubRole, requireAlternateClubOwner } from '@/lib/governance/club-privilege'
import { governanceResponse } from '@/lib/governance/errors'
import { legacyClubMembershipChange, updateLegacyClubMember } from '@/lib/legacy-club-membership'

const schema = z.object({ status: z.enum(['ACTIVE', 'INACTIVE']).optional(), role: z.enum(['MEMBER', 'MANAGER', 'OWNER']).optional(), reauthPassword: z.unknown().optional() }).refine((value) => value.status || value.role)

export async function PATCH(request: Request, context: { params: Promise<{ id: string; membershipId: string }> }) {
  const { id: clubId, membershipId } = await context.params
  const body: unknown = await request.json().catch(() => null)
  const legacyChange = legacyClubMembershipChange.safeParse(body)
  if (legacyChange.success) return updateLegacyClubMember(clubId, membershipId, legacyChange.data)

  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })
  const parsed = schema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'وضعیت عضویت معتبر نیست.' }, { status: 422 })
  const club = await db.growthClub.findFirst({ where: { id: clubId, organizationId: scope.organizationId }, select: { id: true, capacity: true } })
  if (!club) return NextResponse.json({ error: 'باشگاه در مجموعهٔ جاری پیدا نشد.' }, { status: 404 })
  if (!canAccessClub(scope, club.id, membershipManage)) return NextResponse.json({ error: 'مدیر این باشگاه نیستید.' }, { status: 403 })
  const member = await db.growthClubMember.findFirst({ where: { id: membershipId, clubId }, select: { id: true, userId: true, role: true, status: true } })
  if (!member) return NextResponse.json({ error: 'عضویت پیدا نشد.' }, { status: 404 })
  const isOwner = canAccessClub(scope, clubId, memberRoleAssign)
  if (parsed.data.role === 'OWNER' && !canAccessClub(scope, clubId, ownerRoleAssign)) {
    return NextResponse.json({ error: 'فقط مدیر سازمان می‌تواند مالک تعیین کند.' }, { status: 403 })
  }
  if (!isOwner && member.role !== 'MEMBER') return NextResponse.json({ error: 'مدیر باشگاه فقط می‌تواند عضویت اعضای عادی را بررسی کند.' }, { status: 403 })
  if (parsed.data.role && !isOwner) return NextResponse.json({ error: 'فقط مالک یا مدیر سازمان می‌تواند اختیارات باشگاه را واگذار کند.' }, { status: 403 })
  if (parsed.data.role && member.status !== 'ACTIVE') return NextResponse.json({ error: 'ابتدا عضویت کاربر را فعال کنید.' }, { status: 409 })
  try {
    const updated = await db.$transaction(async (tx) => {
      const access = await resolveAttendanceClubManager(tx, scope, clubId)
      if ('error' in access) throw new Error(access.status === 404 ? 'CLUB_NOT_FOUND' : 'ACTOR_PERMISSION_CHANGED')
      const currentClub = access.club
      const isOwner = access.canAssignRoles
      if (parsed.data.role === 'OWNER' && !access.canAssignOwner) throw new Error('ACTOR_PERMISSION_CHANGED')
      const current = await tx.growthClubMember.findFirst({ where: { id: member.id, clubId }, select: { id: true, role: true, status: true } })
      if (!current) throw new Error('MEMBERSHIP_CHANGED')
      if (current.role !== member.role || current.status !== member.status) throw new Error('MEMBERSHIP_CHANGED')
      if (!isOwner && current.role !== 'MEMBER') throw new Error('ACTOR_PERMISSION_CHANGED')
      if (parsed.data.status === 'ACTIVE' && current.status !== 'ACTIVE' && current.role === 'OWNER' && !access.canAssignOwner) {
        throw new Error('ACTOR_PERMISSION_CHANGED')
      }
      if (parsed.data.role && !isOwner) throw new Error('ACTOR_PERMISSION_CHANGED')
      if (parsed.data.role && current.status !== 'ACTIVE') throw new Error('MEMBERSHIP_NOT_ACTIVE')
      const nextRole = parsed.data.role ?? current.role
      const roleChanged = nextRole !== current.role
      const statusChanged = parsed.data.status !== undefined && parsed.data.status !== current.status
      if ((roleChanged || statusChanged) && (isPrivilegedClubRole(nextRole) || isPrivilegedClubRole(current.role))) {
        const grantsPrivilege = isPrivilegedClubRole(nextRole) && (roleChanged || parsed.data.status === 'ACTIVE')
        await confirmClubRoleChange(tx, scope.userId, member.userId, parsed.data.reauthPassword, grantsPrivilege)
      }
      if (current.role === 'OWNER' && current.status === 'ACTIVE' && (nextRole !== 'OWNER' || parsed.data.status === 'INACTIVE')) {
        await requireAlternateClubOwner(tx, scope.organizationId, clubId, member.userId)
      }
      if (parsed.data.status === 'ACTIVE' && current.status !== 'ACTIVE' && currentClub.capacity !== null) {
        const activeCount = await tx.growthClubMember.count({ where: { clubId, status: 'ACTIVE', id: { not: current.id } } })
        if (activeCount >= currentClub.capacity) throw new Error('CLUB_FULL')
      }
      return tx.growthClubMember.updateMany({
        where: { id: current.id, clubId, role: current.role, status: current.status },
        data: { ...(parsed.data.status ? { status: parsed.data.status } : {}), ...(parsed.data.role ? { role: parsed.data.role } : {}) },
      }).then(async (result) => {
        if (!result.count) throw new Error('MEMBERSHIP_CHANGED')
        const updatedMember = await tx.growthClubMember.findUniqueOrThrow({ where: { id: current.id }, select: { id: true, status: true, role: true } })
        if (updatedMember.role !== current.role || updatedMember.status !== current.status) {
          await recordAttendanceAudit(tx, { organizationId: scope.organizationId, clubId, actorId: scope.userId,
            action: updatedMember.role !== current.role ? 'MEMBER_ROLE' : 'MEMBER_STATUS', details: {
              memberId: current.id, userId: member.userId, fromRole: current.role, toRole: updatedMember.role,
              fromStatus: current.status, toStatus: updatedMember.status,
            },
          })
        }
        return updatedMember
      })
    }, { isolationLevel: 'Serializable' })
    return NextResponse.json({ membership: updated })
  } catch (error) {
    const denied = governanceResponse(error)
    if (denied) return denied
    if (error instanceof Error && error.message === 'CLUB_FULL') return NextResponse.json({ error: 'ظرفیت باشگاه تکمیل است.' }, { status: 409 })
    if (error instanceof Error && error.message === 'CLUB_NOT_FOUND') return NextResponse.json({ error: 'باشگاه در مجموعهٔ جاری پیدا نشد.' }, { status: 404 })
    if (error instanceof Error && error.message === 'ACTOR_PERMISSION_CHANGED') return NextResponse.json({ error: 'دسترسی شما تغییر کرده است؛ فهرست را تازه‌سازی کنید.' }, { status: 403 })
    if (error instanceof Error && error.message === 'MEMBERSHIP_NOT_ACTIVE') return NextResponse.json({ error: 'ابتدا عضویت کاربر را فعال کنید.' }, { status: 409 })
    if (error instanceof Error && error.message === 'MEMBERSHIP_CHANGED') return NextResponse.json({ error: 'عضویت هم‌زمان تغییر کرد؛ فهرست را تازه‌سازی کنید.' }, { status: 409 })
    if (isClubMembershipWriteConflict(error)) return NextResponse.json({ error: 'ظرفیت هم‌زمان تغییر کرد؛ فهرست را تازه‌سازی کنید.' }, { status: 409 })
    return NextResponse.json({ error: 'به‌روزرسانی عضویت انجام نشد.' }, { status: 500 })
  }
}
