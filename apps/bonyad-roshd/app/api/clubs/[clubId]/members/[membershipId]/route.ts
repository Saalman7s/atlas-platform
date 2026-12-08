import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getClubScope, canManageClub } from '@/lib/clubs/access'
import { db } from '@/lib/db'

const schema = z.object({ status: z.enum(['ACTIVE', 'INACTIVE']).optional(), role: z.enum(['MEMBER', 'MANAGER', 'OWNER']).optional() }).refine((value) => value.status || value.role)

export async function PATCH(request: Request, context: { params: Promise<{ clubId: string; membershipId: string }> }) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })
  const { clubId, membershipId } = await context.params
  const parsed = schema.safeParse(await request.json().catch(() => null))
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
      if (member.role === 'OWNER' && (parsed.data.role && parsed.data.role !== 'OWNER' || parsed.data.status === 'INACTIVE')) {
        const otherOwners = await tx.growthClubMember.count({ where: { clubId, id: { not: member.id }, role: 'OWNER', status: 'ACTIVE' } })
        if (otherOwners === 0) throw new Error('LAST_OWNER')
      }
      if (parsed.data.status === 'ACTIVE' && member.status !== 'ACTIVE' && club.capacity !== null) {
        const activeCount = await tx.growthClubMember.count({ where: { clubId, status: 'ACTIVE', id: { not: member.id } } })
        if (activeCount >= club.capacity) throw new Error('CLUB_FULL')
      }
      return tx.growthClubMember.update({ where: { id: member.id }, data: { ...(parsed.data.status ? { status: parsed.data.status } : {}), ...(parsed.data.role ? { role: parsed.data.role } : {}) }, select: { id: true, status: true, role: true } })
    }, { isolationLevel: 'Serializable' })
    return NextResponse.json({ membership: updated })
  } catch (error) {
    if (error instanceof Error && error.message === 'CLUB_FULL') return NextResponse.json({ error: 'ظرفیت باشگاه تکمیل است.' }, { status: 409 })
    if (error instanceof Error && error.message === 'LAST_OWNER') return NextResponse.json({ error: 'برای باشگاه باید دست‌کم یک مالک فعال باقی بماند.' }, { status: 409 })
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2034') return NextResponse.json({ error: 'ظرفیت هم‌زمان تغییر کرد؛ فهرست را تازه‌سازی کنید.' }, { status: 409 })
    return NextResponse.json({ error: 'به‌روزرسانی عضویت انجام نشد.' }, { status: 500 })
  }
}
