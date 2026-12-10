import { NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/bonyad/lib/db'
import { getClubScope } from '@/bonyad/lib/clubs/access'

const bodySchema = z.object({
  name: z.string().trim().min(2).max(120),
  summary: z.string().trim().max(300).optional(),
})

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'club'
}

export async function POST(request: Request) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })
  if (scope.role !== 'ADMIN' && scope.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'فقط مدیر مجموعه می‌تواند باشگاه ایجاد کند.' }, { status: 403 })
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'اطلاعات باشگاه معتبر نیست.' }, { status: 422 })
  }
  const { name, summary } = parsed.data

  let slug = slugify(name)
  const existing = await db.growthClub.findUnique({ where: { organizationId_slug: { organizationId: scope.organizationId, slug } } }).catch(() => null)
  if (existing) slug = `${slug}-${Date.now().toString(36)}`

  try {
    const club = await db.growthClub.create({
      data: {
        organizationId: scope.organizationId,
        slug,
        name,
        summary: summary || name,
      },
      select: { id: true, name: true, slug: true },
    })
    await db.growthClubMember.create({ data: { clubId: club.id, userId: scope.userId, role: 'OWNER', status: 'ACTIVE' } })
    return NextResponse.json({ club }, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: 'ایجاد باشگاه انجام نشد؛ دوباره تلاش کنید.' }, { status: 500 })
  }
}
