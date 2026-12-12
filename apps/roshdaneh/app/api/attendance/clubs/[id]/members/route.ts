import { NextResponse } from 'next/server'
import { db } from '@/bonyad/lib/db'
import { getClubScope, canManageClub } from '@/bonyad/lib/clubs/access'
import { normalizeMobile } from '@/bonyad/lib/registration'
import { logAttendanceAudit } from '@/lib/attendance-audit'

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })

  const { id } = await params
  const club = await db.growthClub.findFirst({ where: { id, organizationId: scope.organizationId }, select: { id: true } })
  if (!club) return NextResponse.json({ error: 'باشگاه در مجموعهٔ جاری پیدا نشد.' }, { status: 404 })
  if (!await canManageClub(scope.userId, scope.organizationId, club.id, scope.role)) {
    return NextResponse.json({ error: 'فقط مدیر یا مالک باشگاه می‌تواند عضو اضافه کند.' }, { status: 403 })
  }

  const body = await request.json().catch(() => null)
  const phone = normalizeMobile(body?.phone)
  if (!phone) return NextResponse.json({ error: 'شمارهٔ موبایل معتبر وارد کنید.' }, { status: 422 })

  const user = await db.user.findFirst({ where: { phone, isActive: true }, select: { id: true, name: true } })
  if (!user) return NextResponse.json({ error: 'کاربری با این شماره پیدا نشد.' }, { status: 404 })

  const membership = await db.organizationMembership.findUnique({
    where: { userId_organizationId: { userId: user.id, organizationId: scope.organizationId } },
    select: { active: true },
  })
  if (!membership?.active) return NextResponse.json({ error: 'این کاربر عضو این مجموعه نیست.' }, { status: 422 })

  const existing = await db.growthClubMember.findUnique({
    where: { clubId_userId: { clubId: club.id, userId: user.id } },
    select: { status: true },
  })
  const member = await db.growthClubMember.upsert({
    where: { clubId_userId: { clubId: club.id, userId: user.id } },
    update: { status: 'ACTIVE' },
    create: { clubId: club.id, userId: user.id, role: 'MEMBER', status: 'ACTIVE' },
    select: { id: true, role: true, user: { select: { id: true, name: true } } },
  })
  if (!existing || existing.status !== 'ACTIVE') {
    void logAttendanceAudit({
      organizationId: scope.organizationId, clubId: club.id, actorId: scope.userId, action: 'MEMBER_ADD',
      details: { memberId: member.id, userId: member.user.id, userName: member.user.name, role: member.role },
    })
  }
  return NextResponse.json({ member }, { status: 201 })
}
