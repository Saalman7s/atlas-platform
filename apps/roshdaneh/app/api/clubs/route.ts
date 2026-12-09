import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { z } from 'zod'
import { authOptions } from '@/bonyad/lib/auth'
import { getClubScope, hasApprovedOrganizationAccess } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'

const createClubSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(100),
  summary: z.string().trim().min(10).max(300),
  description: z.string().trim().max(3000).optional().nullable(),
  category: z.string().trim().min(2).max(50).default('GENERAL'),
  meetingDay: z.string().trim().max(100).optional().nullable(),
  capacity: z.number().int().min(1).max(5000).optional().nullable(),
})

export async function GET() {
  const scope = await getClubScope()

  // کاربری که هنوز عضویتش تأیید نشده هم باید فهرست باشگاه‌ها را ببیند؛
  // فقط ساخت باشگاه و درخواست عضویت به دسترسی تأییدشده نیاز دارد.
  let userId = scope?.userId
  let organizationId = scope?.organizationId
  if (!userId || !organizationId) {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) return NextResponse.json({ error: 'برای دیدن باشگاه‌ها باید وارد شوید.' }, { status: 401 })
    userId = session.user.id
    const organization = await db.organization.findFirst({
      where: { active: true },
      orderBy: { name: 'asc' },
      select: { id: true },
    })
    organizationId = organization?.id
  }
  if (!organizationId) return NextResponse.json({ error: 'مجموعهٔ فعالی پیدا نشد.' }, { status: 404 })

  const isAdmin = scope?.role === 'ADMIN' || scope?.role === 'SUPER_ADMIN'
  const canCreate = Boolean(scope) && (isAdmin || await hasApprovedOrganizationAccess(userId, organizationId))

  const clubs = await db.growthClub.findMany({
    where: { organizationId },
    orderBy: { name: 'asc' },
    select: {
      id: true, slug: true, name: true, summary: true, description: true, category: true,
      capacity: true, meetingDay: true, status: true, icon: true,
      members: { where: { userId }, select: { role: true, status: true } },
      _count: { select: { members: { where: { status: 'ACTIVE' } }, posts: true } },
    },
  })

  return NextResponse.json({
    canCreate,
    canManageAll: isAdmin,
    clubs: clubs.map((club) => {
      const membership = club.members[0] ?? null
      return {
        id: club.id,
        slug: club.slug,
        name: club.name,
        summary: club.summary,
        description: club.description,
        category: club.category,
        capacity: club.capacity,
        meetingDay: club.meetingDay,
        status: club.status,
        icon: club.icon,
        memberCount: club._count.members,
        postCount: club._count.posts,
        membership: membership ? { role: membership.role, status: membership.status } : null,
        membershipStatus: membership?.status ?? null,
      }
    }),
  })
}

export async function POST(req: NextRequest) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })

  const isAdmin = scope.role === 'ADMIN' || scope.role === 'SUPER_ADMIN'
  const canCreate = isAdmin || await hasApprovedOrganizationAccess(scope.userId, scope.organizationId)
  if (!canCreate) return NextResponse.json({ error: 'ساخت باشگاه برای شما مجاز نیست.' }, { status: 403 })

  const parsed = createClubSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'اطلاعات باشگاه معتبر نیست.' }, { status: 422 })

  const { name, slug, summary, description, category, meetingDay, capacity } = parsed.data
  try {
    const club = await db.$transaction(async (transaction) => {
      const created = await transaction.growthClub.create({
        data: {
          organizationId: scope.organizationId,
          slug,
          name,
          summary,
          description: description || null,
          category,
          meetingDay: meetingDay || null,
          capacity: capacity ?? null,
        },
        select: { id: true, slug: true, name: true },
      })
      await transaction.growthClubMember.create({
        data: { clubId: created.id, userId: scope.userId, role: 'OWNER', status: 'ACTIVE' },
      })
      return created
    })
    return NextResponse.json({ club }, { status: 201 })
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
      return NextResponse.json({ error: 'این شناسهٔ کوتاه قبلاً برای باشگاه دیگری ثبت شده است.' }, { status: 409 })
    }
    return NextResponse.json({ error: 'ساخت باشگاه انجام نشد.' }, { status: 500 })
  }
}
