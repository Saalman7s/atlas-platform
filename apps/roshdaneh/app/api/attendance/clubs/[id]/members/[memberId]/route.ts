import { NextResponse } from 'next/server'
import { db } from '@/bonyad/lib/db'
import { getClubScope, canManageClub } from '@/bonyad/lib/clubs/access'
import { logAttendanceAudit } from '@/lib/attendance-audit'

const ROLES = ['MEMBER', 'MANAGER', 'OWNER'] as const

async function loadMember(params: Promise<{ id: string; memberId: string }>) {
  const scope = await getClubScope()
  if (!scope) return { error: NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 }) }

  const { id, memberId } = await params
  const club = await db.growthClub.findFirst({ where: { id, organizationId: scope.organizationId }, select: { id: true } })
  if (!club) return { error: NextResponse.json({ error: 'باشگاه در مجموعهٔ جاری پیدا نشد.' }, { status: 404 }) }
  if (!await canManageClub(scope.userId, scope.organizationId, club.id, scope.role)) {
    return { error: NextResponse.json({ error: 'فقط مدیر یا مالک باشگاه می‌تواند اعضا را تغییر دهد.' }, { status: 403 }) }
  }

  const member = await db.growthClubMember.findFirst({
    where: { id: memberId, clubId: club.id },
    select: { id: true, userId: true, role: true, status: true, user: { select: { name: true } } },
  })
  if (!member) return { error: NextResponse.json({ error: 'عضو در این باشگاه پیدا نشد.' }, { status: 404 }) }

  return { scope, club, member }
}

async function isLastOwner(clubId: string, member: { role: string; status: string }, nextRole?: string) {
  if (member.role !== 'OWNER' || member.status !== 'ACTIVE') return false
  if (nextRole === 'OWNER') return false
  const owners = await db.growthClubMember.count({ where: { clubId, role: 'OWNER', status: 'ACTIVE' } })
  return owners <= 1
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string; memberId: string }> }) {
  const loaded = await loadMember(params)
  if ('error' in loaded) return loaded.error
  const { scope, club, member } = loaded
  const isOrgAdmin = scope.role === 'ADMIN' || scope.role === 'SUPER_ADMIN'

  const body = await request.json().catch(() => null)
  const role = body?.role
  if (!ROLES.includes(role)) return NextResponse.json({ error: 'نقش معتبر نیست.' }, { status: 422 })
  if (!isOrgAdmin && (role === 'OWNER' || member.role === 'OWNER')) {
    return NextResponse.json({ error: 'فقط مدیر مجموعه می‌تواند مالک تعیین کند یا نقش مالک را تغییر دهد.' }, { status: 403 })
  }
  if (await isLastOwner(club.id, member, role)) {
    return NextResponse.json({ error: 'باشگاه باید حداقل یک مالک فعال داشته باشد.' }, { status: 422 })
  }

  const updated = await db.growthClubMember.update({
    where: { id: member.id },
    data: { role },
    select: { id: true, role: true, user: { select: { id: true, name: true } } },
  })
  void logAttendanceAudit({
    organizationId: scope.organizationId, clubId: club.id, actorId: scope.userId, action: 'MEMBER_ROLE',
    details: { memberId: member.id, userId: member.userId, userName: member.user.name, fromRole: member.role, toRole: role },
  })
  return NextResponse.json({ member: updated })
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string; memberId: string }> }) {
  const loaded = await loadMember(params)
  if ('error' in loaded) return loaded.error
  const { scope, club, member } = loaded
  const isOrgAdmin = scope.role === 'ADMIN' || scope.role === 'SUPER_ADMIN'

  if (!isOrgAdmin && member.role === 'OWNER') {
    return NextResponse.json({ error: 'فقط مدیر مجموعه می‌تواند مالک را حذف کند.' }, { status: 403 })
  }
  if (await isLastOwner(club.id, member)) {
    return NextResponse.json({ error: 'باشگاه باید حداقل یک مالک فعال داشته باشد.' }, { status: 422 })
  }

  await db.growthClubMember.update({ where: { id: member.id }, data: { status: 'INACTIVE' } })
  void logAttendanceAudit({
    organizationId: scope.organizationId, clubId: club.id, actorId: scope.userId, action: 'MEMBER_REMOVE',
    details: { memberId: member.id, userId: member.userId, userName: member.user.name, role: member.role },
  })
  return NextResponse.json({ ok: true })
}
