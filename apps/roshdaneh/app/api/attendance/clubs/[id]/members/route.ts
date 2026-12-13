import { NextResponse } from 'next/server'
import { db } from '@/bonyad/lib/db'
import { getClubScope } from '@/bonyad/lib/clubs/access'
import { isClubMembershipWriteConflict, resolveAttendanceClubManager } from '@/bonyad/lib/clubs/attendance-membership'
import { confirmClubRoleChange, isPrivilegedClubRole } from '@/lib/governance/club-privilege'
import { governanceResponse } from '@/lib/governance/errors'
import { normalizeMobile } from '@/bonyad/lib/registration'

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })
  const { id } = await params
  const body = await request.json().catch(() => null)
  const phone = normalizeMobile(body?.phone)
  if (!phone) return NextResponse.json({ error: 'شمارهٔ موبایل معتبر وارد کنید.' }, { status: 422 })

  try {
    return await db.$transaction(async (tx) => {
      const access = await resolveAttendanceClubManager(tx, scope, id)
      if ('error' in access) return NextResponse.json({ error: access.error }, { status: access.status })
      const { club } = access
      const user = await tx.user.findFirst({
        where: { phone, isActive: true, memberships: { some: { organizationId: scope.organizationId, active: true } } },
        select: { id: true },
      })
      if (!user) return NextResponse.json({ error: 'عضوی با این شماره در مجموعهٔ جاری پیدا نشد.' }, { status: 404 })

      const existing = await tx.growthClubMember.findUnique({
        where: { clubId_userId: { clubId: club.id, userId: user.id } }, select: { status: true, role: true },
      })
      if (existing?.status !== 'ACTIVE') {
        if (existing && existing.role !== 'MEMBER' && !access.canAssignOwner) {
          return NextResponse.json({ error: 'فعال‌سازی نقش مدیریتی به اختیار مدیر مجموعه نیاز دارد.' }, { status: 403 })
        }
        if (existing && isPrivilegedClubRole(existing.role)) {
          await confirmClubRoleChange(tx, scope.userId, user.id, body?.reauthPassword, true)
        }
        if (club.capacity !== null) {
          const reserved = await tx.growthClubMember.count({ where: {
            clubId: club.id, userId: { not: user.id }, status: { in: ['ACTIVE', 'REQUESTED'] },
          } })
          if (reserved >= club.capacity) return NextResponse.json({ error: 'ظرفیت باشگاه تکمیل است.' }, { status: 409 })
        }
      }
      const member = await tx.growthClubMember.upsert({
        where: { clubId_userId: { clubId: club.id, userId: user.id } },
        update: { status: 'ACTIVE' }, create: { clubId: club.id, userId: user.id },
        select: { id: true, role: true, user: { select: { id: true, name: true } } },
      })
      if (existing?.status !== 'ACTIVE') await tx.attendanceAuditLog.create({ data: {
        organizationId: scope.organizationId, clubId: club.id, actorId: scope.userId, action: 'MEMBER_ADD',
        details: { memberId: member.id, userId: member.user.id, userName: member.user.name, role: member.role },
      } })
      return NextResponse.json({ member }, { status: 201 })
    }, { isolationLevel: 'Serializable' })
  } catch (error) {
    const denied = governanceResponse(error)
    if (denied) return denied
    if (isClubMembershipWriteConflict(error)) {
      return NextResponse.json({ error: 'عضویت یا ظرفیت هم‌زمان تغییر کرد؛ دوباره تلاش کنید.' }, { status: 409 })
    }
    throw error
  }
}
