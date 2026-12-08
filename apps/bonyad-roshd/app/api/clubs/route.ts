import { NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getClubScope, hasApprovedOrganizationAccess } from '@/lib/clubs/access'

const createSchema = z.object({
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80),
  name: z.string().trim().min(2).max(100),
  summary: z.string().trim().min(10).max(300),
  description: z.string().trim().max(3000).optional().default(''),
  category: z.string().trim().min(2).max(50).default('GENERAL'),
  capacity: z.number().int().positive().max(5000).nullable().default(null),
  meetingDay: z.string().trim().max(100).optional().default(''),
})

export async function GET() {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })
  const approved = scope.role === 'ADMIN' || scope.role === 'SUPER_ADMIN' || await hasApprovedOrganizationAccess(scope.userId, scope.organizationId)
  if (!approved) return NextResponse.json({ error: 'درخواست عضویت مجموعه باید تأیید شده باشد.' }, { status: 403 })
  const clubs = await db.growthClub.findMany({
    where: { organizationId: scope.organizationId }, orderBy: [{ status: 'asc' }, { name: 'asc' }],
    select: {
      id: true, slug: true, name: true, summary: true, description: true, category: true, capacity: true, meetingDay: true, status: true,
      _count: { select: { members: { where: { status: 'ACTIVE' } } } },
      members: { where: { userId: scope.userId }, select: { role: true, status: true } },
    },
  })
  return NextResponse.json({ canCreate: scope.role === 'ADMIN' || scope.role === 'SUPER_ADMIN', clubs: clubs.map(({ members, ...club }) => ({ ...club, membership: members[0] ?? null })) })
}

export async function POST(request: Request) {
  const scope = await getClubScope()
  if (!scope || !['ADMIN', 'SUPER_ADMIN'].includes(scope.role)) return NextResponse.json({ error: 'ساخت باشگاه دسترسی مدیر مجموعه می‌خواهد.' }, { status: 403 })
  const parsed = createSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'اطلاعات باشگاه معتبر نیست.' }, { status: 422 })
  try {
    const club = await db.$transaction(async (tx) => {
      const created = await tx.growthClub.create({
        data: { ...parsed.data, description: parsed.data.description || null, meetingDay: parsed.data.meetingDay || null, organizationId: scope.organizationId },
        select: { id: true, slug: true, name: true },
      })
      await tx.growthClubMember.create({ data: { clubId: created.id, userId: scope.userId, role: 'OWNER', status: 'ACTIVE' } })
      return created
    })
    return NextResponse.json({ club }, { status: 201 })
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') return NextResponse.json({ error: 'شناسهٔ کوتاه این باشگاه قبلاً استفاده شده است.' }, { status: 409 })
    return NextResponse.json({ error: 'ساخت باشگاه انجام نشد.' }, { status: 500 })
  }
}
