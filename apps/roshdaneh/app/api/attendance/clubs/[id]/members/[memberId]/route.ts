import { NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/bonyad/lib/db'
import { getClubScope } from '@/bonyad/lib/clubs/access'
import { isClubMembershipWriteConflict, resolveAttendanceClubManager } from '@/bonyad/lib/clubs/attendance-membership'
import { confirmClubRoleChange, isPrivilegedClubRole, requireAlternateClubOwner } from '@/lib/governance/club-privilege'
import { governanceResponse } from '@/lib/governance/errors'

const roleSchema = z.object({ role: z.enum(['MEMBER', 'MANAGER', 'OWNER']), reauthPassword: z.unknown().optional() })
type Params = Promise<{ id: string; memberId: string }>

async function changeMember(params: Params, password: unknown, role?: z.infer<typeof roleSchema>['role']) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })
  const { id, memberId } = await params
  try {
    return await db.$transaction(async (tx) => {
      const access = await resolveAttendanceClubManager(tx, scope, id)
      if ('error' in access) return NextResponse.json({ error: access.error }, { status: access.status })
      const { club, canAssignRoles, canAssignOwner } = access
      const member = await tx.growthClubMember.findFirst({
        where: { id: memberId, clubId: club.id },
        select: { id: true, role: true, status: true, user: { select: { id: true, name: true } } },
      })
      if (!member) return NextResponse.json({ error: 'عضو در این باشگاه پیدا نشد.' }, { status: 404 })
      if ((!canAssignRoles && (role || member.role !== 'MEMBER')) || (!canAssignOwner && role === 'OWNER')) {
        return NextResponse.json({ error: 'اختیار تغییر این عضویت را ندارید.' }, { status: 403 })
      }
      if (role && member.status !== 'ACTIVE') return NextResponse.json({ error: 'ابتدا عضویت کاربر را فعال کنید.' }, { status: 409 })
      if (!role && member.status === 'INACTIVE') return NextResponse.json({ ok: true })
      if (role === member.role) return NextResponse.json({ member: { id: member.id, role: member.role, user: member.user } })
      const grantsPrivilege = Boolean(role && isPrivilegedClubRole(role))
      if (grantsPrivilege || isPrivilegedClubRole(member.role)) await confirmClubRoleChange(tx, scope.userId, member.user.id, password, grantsPrivilege)
      if (member.role === 'OWNER' && member.status === 'ACTIVE' && role !== 'OWNER') {
        await requireAlternateClubOwner(tx, scope.organizationId, club.id, member.user.id)
      }

      const updated = await tx.growthClubMember.update({
        where: { id: member.id }, data: role ? { role } : { status: 'INACTIVE', role: 'MEMBER' },
        select: { id: true, role: true, user: { select: { id: true, name: true } } },
      })
      await tx.attendanceAuditLog.create({ data: {
        organizationId: scope.organizationId, clubId: club.id, actorId: scope.userId, action: role ? 'MEMBER_ROLE' : 'MEMBER_REMOVE',
        details: {
          memberId: member.id, userId: member.user.id, userName: member.user.name,
          ...(role ? { fromRole: member.role, toRole: role } : { role: member.role }),
        },
      } })
      return NextResponse.json(role ? { member: updated } : { ok: true })
    }, { isolationLevel: 'Serializable' })
  } catch (error) {
    const denied = governanceResponse(error)
    if (denied) return denied
    if (isClubMembershipWriteConflict(error)) {
      return NextResponse.json({ error: 'عضویت هم‌زمان تغییر کرد؛ دوباره تلاش کنید.' }, { status: 409 })
    }
    throw error
  }
}

export async function PATCH(request: Request, { params }: { params: Params }) {
  const result = roleSchema.safeParse(await request.json().catch(() => null))
  if (!result.success) return NextResponse.json({ error: 'نقش معتبر نیست.' }, { status: 422 })
  return changeMember(params, result.data.reauthPassword, result.data.role)
}

export async function DELETE(request: Request, { params }: { params: Params }) {
  const body = await request.json().catch(() => null)
  return changeMember(params, body?.reauthPassword)
}
