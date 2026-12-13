import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getClubScope, canManageClub } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'
import { canRemoveActiveOwner } from '@/bonyad/lib/clubs/policy'
import { legacyClubMembershipChange, updateLegacyClubMember } from '@/lib/legacy-club-membership'

const schema = z.object({ status: z.enum(['ACTIVE', 'INACTIVE']).optional(), role: z.enum(['MEMBER', 'MANAGER', 'OWNER']).optional() }).refine((value) => value.status || value.role)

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
  if (!await canManageClub(scope.userId, scope.organizationId, club.id, scope.role)) return NextResponse.json({ error: 'مدیر این باشگاه نیستید.' }, { status: 403 })
  const member = await db.growthClubMember.findFirst({ where: { id: membershipId, clubId }, select: { id: true, userId: true, role: true, status: true } })
  if (!member) return NextResponse.json({ error: 'عضویت پیدا نشد.' }, { status: 404 })
  const isOrgAdmin = scope.role === 'ADMIN' || scope.role === 'SUPER_ADMIN'
  const actor = isOrgAdmin ? null : await db.growthClubMember.findFirst({ where: { clubId, userId: scope.userId, status: 'ACTIVE' }, select: { role: true } })
  const isOwner = isOrgAdmin || actor?.role === 'OWNER'
  if (!isOwner && member.role !== 'MEMBER') return NextResponse.json({ error: 'مدیر باشگاه فقط می‌تواند عضویت اعضای عادی را بررسی کند.' }, { status: 403 })
  if (parsed.data.role && !isOwner) return NextResponse.json({ error: 'فقط مالک یا مدیر سازمان می‌تواند اختیارات باشگاه را واگذار کند.' }, { status: 403 })
  if (parsed.data.role && member.status !== 'ACTIVE') return NextResponse.json({ error: 'ابتدا عضویت کاربر را فعال کنید.' }, { status: 409 })
  try {
    const updated = await db.$transaction(async (tx) => {
      let isOrgAdmin = false
      if (scope.role === 'SUPER_ADMIN') {
        const [user, organization] = await Promise.all([
          tx.user.findUnique({ where: { id: scope.userId }, select: { role: true } }),
          tx.organization.findFirst({ where: { id: scope.organizationId, active: true }, select: { id: true } }),
        ])
        if (user?.role !== 'SUPER_ADMIN' || !organization) throw new Error('ACTOR_PERMISSION_CHANGED')
        isOrgAdmin = true
      } else {
        const organizationMembership = await tx.organizationMembership.findUnique({
          where: { userId_organizationId: { userId: scope.userId, organizationId: scope.organizationId } },
          select: { role: true, active: true, organization: { select: { active: true } } },
        })
        if (!organizationMembership?.active || !organizationMembership.organization.active || organizationMembership.role !== scope.role) {
          throw new Error('ACTOR_PERMISSION_CHANGED')
        }
        isOrgAdmin = organizationMembership.role === 'ADMIN'
      }
      const currentClub = await tx.growthClub.findFirst({ where: { id: clubId, organizationId: scope.organizationId }, select: { id: true, capacity: true } })
      if (!currentClub) throw new Error('CLUB_NOT_FOUND')
      const actor = isOrgAdmin ? null : await tx.growthClubMember.findFirst({
        where: { clubId, userId: scope.userId, status: 'ACTIVE', role: { in: ['OWNER', 'MANAGER'] } }, select: { role: true },
      })
      if (!isOrgAdmin && !actor) throw new Error('ACTOR_PERMISSION_CHANGED')
      const isOwner = isOrgAdmin || actor?.role === 'OWNER'
      const current = await tx.growthClubMember.findFirst({ where: { id: member.id, clubId }, select: { id: true, role: true, status: true } })
      if (!current) throw new Error('MEMBERSHIP_CHANGED')
      if (current.role !== member.role || current.status !== member.status) throw new Error('MEMBERSHIP_CHANGED')
      if (!isOwner && current.role !== 'MEMBER') throw new Error('ACTOR_PERMISSION_CHANGED')
      if (parsed.data.role && !isOwner) throw new Error('ACTOR_PERMISSION_CHANGED')
      if (parsed.data.role && current.status !== 'ACTIVE') throw new Error('MEMBERSHIP_NOT_ACTIVE')
      if (current.role === 'OWNER' && (parsed.data.role && parsed.data.role !== 'OWNER' || parsed.data.status === 'INACTIVE')) {
        const otherOwners = await tx.growthClubMember.count({ where: { clubId, id: { not: current.id }, role: 'OWNER', status: 'ACTIVE' } })
        if (!canRemoveActiveOwner(current.role, otherOwners)) throw new Error('LAST_OWNER')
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
        return tx.growthClubMember.findUniqueOrThrow({ where: { id: current.id }, select: { id: true, status: true, role: true } })
      })
    }, { isolationLevel: 'Serializable' })
    return NextResponse.json({ membership: updated })
  } catch (error) {
    if (error instanceof Error && error.message === 'CLUB_FULL') return NextResponse.json({ error: 'ظرفیت باشگاه تکمیل است.' }, { status: 409 })
    if (error instanceof Error && error.message === 'CLUB_NOT_FOUND') return NextResponse.json({ error: 'باشگاه در مجموعهٔ جاری پیدا نشد.' }, { status: 404 })
    if (error instanceof Error && error.message === 'ACTOR_PERMISSION_CHANGED') return NextResponse.json({ error: 'دسترسی شما تغییر کرده است؛ فهرست را تازه‌سازی کنید.' }, { status: 403 })
    if (error instanceof Error && error.message === 'MEMBERSHIP_NOT_ACTIVE') return NextResponse.json({ error: 'ابتدا عضویت کاربر را فعال کنید.' }, { status: 409 })
    if (error instanceof Error && error.message === 'LAST_OWNER') return NextResponse.json({ error: 'برای باشگاه باید دست‌کم یک مالک فعال باقی بماند.' }, { status: 409 })
    if (error instanceof Error && error.message === 'MEMBERSHIP_CHANGED') return NextResponse.json({ error: 'عضویت هم‌زمان تغییر کرد؛ فهرست را تازه‌سازی کنید.' }, { status: 409 })
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2034') return NextResponse.json({ error: 'ظرفیت هم‌زمان تغییر کرد؛ فهرست را تازه‌سازی کنید.' }, { status: 409 })
    return NextResponse.json({ error: 'به‌روزرسانی عضویت انجام نشد.' }, { status: 500 })
  }
}
