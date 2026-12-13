import { NextResponse } from 'next/server'
import { z } from 'zod'
import { canManageClub, getClubScope } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'

const createActivitySchema = z.object({
  content: z.string().trim().min(3).max(2000),
})

async function getManagedClub(clubId: string) {
  const scope = await getClubScope()
  if (!scope) return { error: NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 }) }
  const club = await db.growthClub.findFirst({
    where: { id: clubId, organizationId: scope.organizationId },
    select: { id: true },
  })
  if (!club) return { error: NextResponse.json({ error: 'باشگاه در مجموعهٔ جاری پیدا نشد.' }, { status: 404 }) }
  if (!await canManageClub(scope.userId, scope.organizationId, club.id, scope.role)) {
    return { error: NextResponse.json({ error: 'مدیر این باشگاه نیستید.' }, { status: 403 }) }
  }
  return { scope, club }
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const access = await getManagedClub(id)
  if (access.error) return access.error

  const activities = await db.growthPost.findMany({
    where: { clubId: id, organizationId: access.scope.organizationId },
    orderBy: { createdAt: 'desc' },
    take: 50,
    select: { id: true, content: true, status: true, createdAt: true, author: { select: { name: true } } },
  })
  return NextResponse.json({ activities }, { headers: { 'Cache-Control': 'private, no-store' } })
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const access = await getManagedClub(id)
  if (access.error) return access.error

  const parsed = createActivitySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'متن فعالیت باید بین ۳ تا ۲۰۰۰ نویسه باشد.' }, { status: 422 })

  try {
    const activity = await db.growthPost.create({
      data: {
        organizationId: access.scope!.organizationId,
        authorId: access.scope!.userId,
        clubId: id,
        content: parsed.data.content,
      },
      select: { id: true, content: true, status: true, createdAt: true, author: { select: { name: true } } },
    })
    return NextResponse.json({ activity }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'ثبت فعالیت انجام نشد.' }, { status: 500 })
  }
}
