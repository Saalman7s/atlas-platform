import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import { db } from '@/bonyad/lib/db'
import { canAccessOrganization, clubCreate, getClubScope } from '@/bonyad/lib/clubs/access'

export async function POST(request: Request) {
  const scope = await getClubScope()
  if (!scope || !canAccessOrganization(scope, clubCreate)) {
    return NextResponse.json({ error: 'فقط مدیر مجموعه می‌تواند باشگاه ایجاد کند.' }, { status: 403 })
  }

  const body = await request.json().catch(() => null)
  const name = typeof body?.name === 'string' ? body.name.trim() : ''
  if (name.length < 2 || name.length > 120) {
    return NextResponse.json({ error: 'نام باشگاه باید بین ۲ تا ۱۲۰ نویسه باشد.' }, { status: 422 })
  }

  try {
    const club = await db.growthClub.create({
      data: {
        organizationId: scope.organizationId, slug: `club-${randomUUID()}`, name, summary: name,
        members: { create: { userId: scope.userId, role: 'OWNER', status: 'ACTIVE' } },
      },
      select: { id: true, name: true, slug: true },
    })
    return NextResponse.json({ club }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'ایجاد باشگاه انجام نشد؛ دوباره تلاش کنید.' }, { status: 500 })
  }
}
